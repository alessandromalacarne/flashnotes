# Load tests

k6 harness for measuring how many concurrent active users the API can carry
on the production box: Oracle Cloud `VM.Standard.E2.1.Micro` (1 GB RAM, ⅛ OCPU
guaranteed), where nginx, the API, PostgreSQL, and Redis all share one machine.

**Run the generator from your machine, never on the VM.** A generator resident
on a 1 GB box steals CPU/RAM from the API and invalidates the numbers.

## What real traffic looks like

The web app talks to the API through `web/src/api.ts` only: sign-in/sign-up,
`GET /auth/me`, and `POST /sync` (whose response carries the full sync state).
The client never calls `GET /sync`; baseline still reads it as a server-cost
probe, not as web traffic. There are no `/notes`·`/groups` routes to exercise.

- **Registered users are cheap; concurrent active users are the cost.**
  10,000 idle accounts are just Postgres rows. What saturates the box is how
  many users sign in and sync at the same time.
- A load-test **VU** (virtual user) that syncs every few seconds is much
  heavier than a real person, who syncs on app open and on change. VU counts
  therefore read as "very active users" — conservative by design.

## Vocabulary

| Term | Meaning |
|---|---|
| VU | One simulated client looping its script |
| Iteration | One loop of a VU's script |
| RPS | Completed requests/second — throughput |
| p95 latency | 95% of requests were faster than this (averages hide the tail) |
| Error rate | Failed requests (5xx, timeouts, 429s); verdict threshold is < 1% |
| Knee | Where adding VUs stops raising RPS and only raises latency — your capacity |
| Think time | Pause between a VU's requests, simulating a human |

## The harness

| File | What it does |
|---|---|
| `seed.js` | Creates `SEED_COUNT` users `loadtest-<RUN_ID>-<n>@example.com` (201 or 409 if present) |
| `smoke.js` | 1 VU: sign-in → sync read → sync push → `me`. Run first, always |
| `baseline.js` | Ramping VUs; each owns one seeded user, signs in once, loops sync read/push with think time. Finds the knee |
| `auth.js` | Sign-in only, rotating through the pool. Isolates the scrypt login cost |
| `cleanup.js` | Signs in and `DELETE /auth/account` for every seeded user of the run |

Baseline pushes update a bounded pool of 50 note ids per user in place, so a
user's stored state (and `GET /sync` payload, which returns *all* their notes)
does not grow during a run. ~5% of pushes carry a 25-note batch; the rest 1–4.

Requests carry no `Origin` header: the API's CSRF protection lets non-browser
clients (no `Origin`) through, so no token juggling is needed.

### Environment variables

| Variable | Default | Meaning |
|---|---|---|
| `BASE_URL` | `http://127.0.0.1:3000` | API origin, no path. Direct API: `:3000`. Through nginx: `https://<domain>/api` |
| `RUN_ID` | `run1` | Namespaces this run's users; use a fresh id per experiment |
| `SEED_COUNT` | `20` (seed/cleanup), `MAX_VUS` (baseline) | Seeded pool size; must be ≥ the largest VU count used with that `RUN_ID` |
| `MAX_VUS` | `20` baseline, `5` auth | Peak virtual users |
| `LOADTEST_PASSWORD` | `loadtest-password-1` | Password for every seeded user |
| `P95_MS` | `2000` | p95 latency threshold per endpoint tag |
| `THINK_MIN_S` / `THINK_MAX_S` | `2` / `5` (baseline), `0.5` / `2` (auth) | Pause range between a VU's calls |
| `LOADTEST_ALLOW_REMOTE` | unset | Must be `1` for seed/cleanup against any non-localhost `BASE_URL` |

Exit code is non-zero when a threshold fails, so runs can gate scripts/CI.

## Prerequisites

[k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) **v2.0.0** —
pinned, because the cookie-jar behaviour the harness relies on is
version-sensitive; v2.0.0 is the tested version. One static binary,
nothing to `npm install`. Or skip installing with Docker/Podman:

```bash
docker run --rm -i --network host -v "$PWD/load":/load grafana/k6:2.0.0 run /load/smoke.js
```

(The scripts run identically; `--network host` makes `127.0.0.1` targets
reachable from inside the container.)

## Phase 1 — local replica (learn the harness)

Your laptop CPU is not the VM, so numbers here mean nothing; this phase proves
the harness and teaches you to read its output.

```bash
# From the repo root: Postgres + Redis
docker compose up -d db redis

# Core is a prerequisite for the API (see AGENTS.md)
cd core && npm run build && cd ..

# API with test throttle limits raised — host env wins over api/.env.
# Raising limits is for local/clone ONLY, never a permanent prod change.
cd api
THROTTLE_LIMIT=100000 AUTH_THROTTLE_LIMIT=100000 \
REDIS_URL="redis://:redis@127.0.0.1:6379" npm run start:dev
```

In another shell, from the repo root:

```bash
export RUN_ID=first SEED_COUNT=50
k6 run load/seed.js      # create the pool (409s on re-run are fine)
k6 run load/smoke.js     # must pass before anything else
k6 run -e MAX_VUS=10 load/baseline.js
k6 run -e MAX_VUS=5 load/auth.js
k6 run load/cleanup.js   # delete the pool when done
```

## Phase 2 — VM clone (measure the real box)

Clone the prod topology on the VM itself, isolated from prod data: a throwaway
database, a second API process on port 3001, Redis DB index 1. You reach it
through an SSH tunnel, so the generator still runs on your machine.

```bash
# On the VM: create the test database and migrate it
sudo -u postgres createdb flashnotes_loadtest
cd /srv/flashnotes/current/api
DATABASE_URL="postgresql://<user>:<password>@localhost/flashnotes_loadtest" npm run db:deploy

# On the VM: launch the clone (raise throttles; NODE_ENV=development keeps the
# session cookie non-Secure so plain-HTTP k6 over the tunnel can carry it)
cd /srv/flashnotes/current/api
PORT=3001 NODE_ENV=development \
THROTTLE_LIMIT=100000 AUTH_THROTTLE_LIMIT=100000 \
DATABASE_URL="postgresql://<user>:<password>@localhost/flashnotes_loadtest" \
REDIS_URL="redis://:<redis-password>@127.0.0.1:6379/1" \
nohup node dist/main > /tmp/flashnotes-loadtest-api.log 2>&1 &
echo $!   # note the PID; kill it when done
```

Credentials above live in `/etc/flashnotes/api.env` on the VM — reuse the same
user/password, only the database name (and Redis index) change.

```bash
# On your machine: tunnel (foreground — run the commands below in a second
# terminal, or add -fN), then seed/smoke/baseline against the clone
ssh -L 3001:127.0.0.1:3001 ubuntu@<vm>

export BASE_URL=http://127.0.0.1:3001 RUN_ID=vm1 SEED_COUNT=200
k6 run load/seed.js
k6 run load/smoke.js
k6 run -e SEED_COUNT=200 -e MAX_VUS=10 load/baseline.js
```

Seed a pool at least as large as the biggest `MAX_VUS` you intend to try.
While a run executes, watch the VM in a second terminal:

```bash
watch -n1 'free -h'        # RAM/swap: the likely first wall on 1 GB
top                        # CPU per process: node vs postgres vs redis
tail -f /tmp/flashnotes-loadtest-api.log
sudo -u postgres psql flashnotes_loadtest -c \
  "SELECT count(*) FROM pg_stat_activity;"
```

**Start at `MAX_VUS=10` and double between runs** (10 → 20 → 40 → …). Stop
escalating when p95 exceeds ~2 s, errors exceed 1%, the box swaps hard, or
prod (co-resident on the same 1 GB) slows noticeably — run off-peak.

Cleanup afterwards: `k6 run load/cleanup.js` (same `BASE_URL`/`RUN_ID`), then
on the VM kill the clone PID and `sudo -u postgres dropdb flashnotes_loadtest`.

### Reading the result

A run's summary tags latency per endpoint (`endpoint:sync-read`, …). The knee
is the largest `MAX_VUS` whose p95 stayed under threshold with < 1% errors;
beyond it, RPS plateaus and latency climbs. Record it:

| Date | Target | MAX_VUS | p95 sync-read | p95 sync-push | p95 sign-in | Error % | Bottleneck observed |
|---|---|---|---|---|---|---|---|
| | local / vm-clone | | | | | | CPU / RAM / PG / Redis / 429 |

## Gotchas

- **429s from one IP are the throttler, not the server.** Prod defaults are
  120 req/min and 5/min on auth (`api/src/security/throttle.config.ts`). A
  single generator IP will hit them long before saturation. On the clone the
  raised limits remove this; against prod-as-is it distorts everything, which
  is why prod-direct is not a phase here.
- **Seed with the target's auth throttle raised**, or seeding itself burns
  minutes of 429 sleeps.
- **[401]s in baseline** mean the session expired or the user was deleted
  (e.g. cleanup ran mid-run); the VU signs in again automatically.
- **Never reuse another run's `RUN_ID`** for a concurrent experiment — the
  pools would collide.
- **Do not point seed/cleanup at prod** casually: they are guarded by
  `LOADTEST_ALLOW_REMOTE=1`, and seeded users are real accounts until cleaned.

## Follow-ups (not in v1)

Once the knee is known: a **soak** profile (hold ~70% of knee for hours;
catches memory/session leaks on 1 GB) and a **spike** profile (instant
0 → knee VUs; morning-rush resilience). Both reuse `baseline.js` mechanics
with different executor stages.
