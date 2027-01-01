# flashnotes

Capture thoughts in seconds. Find them by group later.

## The problem

Quick thoughts die in the wrong place. Note apps ask for a title, tags, a folder — and by the time you've set them up, the thought is gone. Then, when you need those notes, you can't find them again.

flashnotes flips it: **one line of text, one `@group` at the end.** You type `buy coffee @home`, hit Shift+Enter, done. Later, everything you tagged `@blog` is one click away — ready to become a draft post, a shopping list, or whatever you collect there.

## Guarantees

- **Every note belongs somewhere.** A note without a `@group` marker is rejected — no orphaned, unfindable notes.
- **The marker is metadata, not content.** The body is stored as plain text (`buy coffee`), the group as a relation. Exporting or copying a note never drags `@group` noise with it.
- **Grouping is predictable.** Only markers at the end of a note count: `buy coffee @home @work` links both groups, while `@home buy coffee` is plain text. Names are lowercased and deduplicated.
- **No clutter.** A group whose last note is deleted or edited away disappears on its own.
- **Your notes stay yours.** Accounts are protected by hashed passwords and server-side sessions in `HttpOnly` cookies (`SameSite=Lax`, 3-day idle timeout, 14-day absolute lifetime). Every route except sign-up and sign-in requires a live session.

## Use it hosted — no setup

Sign up at **[flashnotes.app](https://flashnotes.app)** and start typing. That's it.

## Self-host in a few minutes

Prerequisites: Node 24+ and a PostgreSQL you can reach.

```bash
# 1. Postgres — pick one
./scripts/pg.sh start        # local Postgres, creates flashnotes + flashnotes_test
docker compose up -d         # or: Postgres via Docker

# 2. Shared domain package
cd core && npm install && npm run build

# 3. API
cd ../api
cp .env.example .env
npm install
npm run prisma:generate
npm run db:migrate
npm run start:dev            # API at http://127.0.0.1:3000

# 4. Web app
cd ../web
npm install
npm run dev                  # app at http://localhost:5173 (proxies /api to the API)
```

Production deploys automatically when a release is published (CI builds,
the server migrates and flips a symlink). Server setup and operations:
[DEPLOY.md](DEPLOY.md).

## Using it

1. Open the app and sign up (password: 12–128 characters).
2. In the composer, type a note ending with one or more `@group` markers and press **Shift+Enter**. The note is saved without the markers.
3. Open **Groups** to see your groups (most used first) and click one to browse its notes.
4. On a group page you can edit or delete notes inline; edits keep the note's existing groups, and adding a trailing marker adds a new one.

Useful details:

- Enter breaks the line, Shift+Enter sends. On touch devices the send shortcut is off — use the send button.
- The UI is available in English today and detects your browser language; you can switch languages explicitly.

## How the rules work

Group parsing is the same in the API and the web app — it lives in `@flashnotes/core` (`core/src/group-parser.ts`), which is the single source of truth. A few examples:

| You type                    | Body saved      | Groups        |
| --------------------------- | --------------- | ------------- |
| `buy coffee @home`          | `buy coffee`    | `home`        |
| `buy coffee @home @work`    | `buy coffee`    | `home, work`  |
| `@home buy coffee`          | (rejected)      | —             |
| `buy coffee @home now`      | (rejected)      | —             |
| `buy coffee #home`          | (rejected)      | —             |

## Performance

Measured with the k6 harness in [load/](load/README.md) (`baseline.js`, ramp to
60 VUs over 6m30s) against the API on the hosted VM shape: an Oracle Cloud
`VM.Standard.E2.1.Micro` with 1 GB RAM (plus 2 GB of swap), running the API,
PostgreSQL, Redis and nginx on one box.

| MAX_VUs | p95 sync-read | p95 sync-push | p95 sign-in | Error % | Throughput      |
| ------- | ------------- | ------------- | ----------- | ------- | --------------- |
| 60      | 75.65 ms      | 138.01 ms     | 1.98 s      | 0%      | 11.98 req/s     |

All thresholds passed: 4,760 requests, 0 failures, 2,350 iterations. RAM was
not the wall — the API process peaked at 18% of RAM. CPU was: the process
briefly hit 101% (one full core) as the VUs signed in around 58 VUs, then
settled to ~18% in steady state. Sign-in is the expensive route (one scrypt
derivation per login), and at 1.98 s its p95 sits just under the 2 s budget,
while sync itself stays under 140 ms at p95. A VU syncing every few seconds
is heavier than a real person, so 60 VUs read as 60 very active users.

## Legal

The hosted service's public documents are available at
[flashnotes.app/privacy](https://flashnotes.app/privacy) and
[flashnotes.app/terms](https://flashnotes.app/terms). The same text lives in
this repository in [PRIVACY.md](PRIVACY.md) (pt-BR + English) and
[TERMS.md](TERMS.md), with the controller's operational LGPD records under
[docs/legal/](docs/legal/README.md).

## Contributing

Development setup, repository layout, testing commands and API reference live in [AGENTS.md](AGENTS.md).
