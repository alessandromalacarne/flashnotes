# Deploying flashnotes

Production deploys automatically when release-please publishes a release on
`master`: the workflow runs the audit + mido gate, builds `core`/`api`/`web`
on the runner, and uploads the versioned tarball (plus its SHA-256) as an
asset on the GitHub Release. The server — unreachable over SSH — polls
GitHub Releases every 5 minutes, downloads a new asset, verifies the
checksum, and hands it to `deploy.sh`, which migrates, flips a symlink,
restarts the API, and health-checks it, rolling back if the check fails.
Publishing the asset is the deploy trigger; expect it live within one poll
interval (average ~2.5 min) plus download time. Nothing builds on the
server, and no inbound port is needed: the box only makes outbound HTTPS
requests to `api.github.com` / `github.com`.

Boot persistence is enabled: the API unit, Redis, and the PostgreSQL
cluster (via `start-conf=auto`) all start on reboot, so the current release
comes back without operator action. One ordering dependency remains: the
API starts from the `current` symlink, so a release must have been deployed
at least once before the first reboot for anything to serve.

## Topology and paths

```text
browser ──HTTPS──▶ nginx (existing config, unchanged)
                     ├── /      → /var/www/flashnotes (symlink, see below)
                     └── /api/  → http://127.0.0.1:3000/ (NestJS API)
                                        ├── PostgreSQL (pg_createcluster cluster "flashnotes")
                                        └── Redis (systemd redis-server, sessions)

server ──outbound HTTPS, every 5 min──▶ api.github.com / github.com
        (polls the latest Release, downloads its tarball asset)
```

| Path                                      | Meaning                                                        |
| ----------------------------------------- | -------------------------------------------------------------- |
| `/srv/flashnotes/releases/<tag>/`         | One unpacked release: `core/`, `api/`, `web/dist`, `scripts/`, `deploy/` |
| `/srv/flashnotes/current`                 | Symlink to the active release                                  |
| `/etc/flashnotes/api.env`                 | API environment (`DATABASE_URL`, `REDIS_URL`, `NODE_ENV=production`), mode `0600` |
| `/etc/systemd/system/flashnotes-api.service` | API unit (enabled at boot); `WorkingDirectory=/srv/flashnotes/current/api` |
| `/etc/sudoers.d/flashnotes`               | Scoped NOPASSWD sudo for `ubuntu` (restart API, start Redis, pg cluster ops) |
| `/var/www/flashnotes`                     | After cutover: symlink to `/srv/flashnotes/current/web/dist`   |
| `/srv/flashnotes/deploy/pull-release.sh`  | Installed poller (manual updates, unlike `deploy.sh` which ships in each release) |
| `/srv/flashnotes/.pull-deployed`          | Last tag the poller deployed; a matching latest release with a different `current` means a manual rollback — respected |
| `/srv/flashnotes/.pull-failed`            | Tag latched after repeated checksum mismatches or a deploy failure; never retried automatically. Delete to force a retry |
| `/srv/flashnotes/.pull-checksum-failures` | Tag + consecutive checksum-mismatch count; a matching pair clears it, the third mismatch latches the tag above |

The release keeps the repository layout because `api` resolves
`@flashnotes/core` through a relative `file:../core` symlink in
`node_modules`. `prisma` is a production dependency so `migrate deploy` works
from the pruned artifact. Prisma engines are the `ubuntu-latest` (x86_64,
glibc) builds — the server must match that platform.

## One-time setup on the server

Prerequisites: Node 24 at the path systemd will use (`command -v node`;
the shipped unit assumes `/usr/bin/node` — adjust `ExecStart` if yours
differs), PostgreSQL cluster and `redis-server` already working as today,
`python3` (stdlib only, for parsing the release JSON), and **outbound HTTPS
to `api.github.com` and `github.com` allowed** — that egress is the whole
deploy path; no inbound port is opened.

```bash
# 1. Directories
sudo mkdir -p /srv/flashnotes/releases /etc/flashnotes
sudo chown ubuntu:ubuntu /srv/flashnotes /srv/flashnotes/releases

# 2. Environment (values migrated from the old api/.env; URL-encode passwords)
sudo install -m 600 -o ubuntu -g ubuntu /dev/null /etc/flashnotes/api.env
sudoedit /etc/flashnotes/api.env   # DATABASE_URL=..., REDIS_URL=..., NODE_ENV=production

# 3. Units + sudoers + poller (from a repo checkout). Enable the API, Redis,
#    and the poll timer for boot persistence.
sudo install -m 644 deploy/flashnotes-api.service /etc/systemd/system/flashnotes-api.service
sudo install -m 644 deploy/flashnotes-deploy-pull.service /etc/systemd/system/flashnotes-deploy-pull.service
sudo install -m 644 deploy/flashnotes-deploy-pull.timer /etc/systemd/system/flashnotes-deploy-pull.timer
sudo install -m 440 deploy/flashnotes.sudoers /etc/sudoers.d/flashnotes
sudo visudo -cf /etc/sudoers.d/flashnotes
sudo mkdir -p /srv/flashnotes/deploy
sudo install -m 755 deploy/pull-release.sh /srv/flashnotes/deploy/pull-release.sh
sudo systemctl daemon-reload
sudo systemctl enable --now redis-server flashnotes-deploy-pull.timer
# Enable the API without starting it: there is no `current` symlink until
# the first deploy flips one, and the manual API (step 4) still owns port
# 3000 meanwhile. The first deploy's restart activates the unit.
sudo systemctl enable flashnotes-api

# 3b. Existing clusters were created --start-conf=manual, which
#     postgresql.service skips at boot. Flip the live one to auto (new
#     clusters created by pg.sh are auto already). This is an operator
#     command, not a NOPASSWD sudoers entry, by design.
sudo sed -i -E 's/^([[:space:]]*start_conf[[:space:]]*=).*/\1 auto/' /etc/postgresql/*/flashnotes/start.conf
grep -H '^start_conf' /etc/postgresql/*/flashnotes/start.conf   # expect: start_conf = auto
sudo -l -U ubuntu   # sanity check the scoped sudo rights

# 4. Stop the manually-run API process. Leave PostgreSQL and Redis running.
```

No GitHub secrets are needed for deploys: CI uploads the asset with the
workflow's own token, and the (public) repo lets the box download it
unauthenticated. The `production` environment still gates the publish job,
which is the last human stop before the box can pull a release.

## First deploy and web-root cutover

Merging the release-please PR triggers the full pipeline automatically: the
workflow uploads the asset, and within one poll interval the timer pulls
it, verifies it, and deploys it (watch `journalctl -u flashnotes-deploy-pull`
to follow along). Once that lands, the API is served from the release and
restarted by systemd. One manual step remains for the web app — it still sits in the old
real directory. While the first deploy runs, nginx briefly serves the old
static build against the new API; paths and the `/api` contract are unchanged,
so this window is harmless.

```bash
sudo mv /var/www/flashnotes /var/www/flashnotes.pre-deploy
sudo ln -s /srv/flashnotes/current/web/dist /var/www/flashnotes
curl -fsSI https://<domain>/ | head   # verify, then remove the .pre-deploy dir
```

No nginx reload is needed: the configured root path does not change, only
what it resolves to.

## Manual rollback

Repoint `current` at the previous release and restart. This does **not**
undo migrations — only roll back across a migration if it was
expand-compatible (the standing discipline for new migrations). The poller
respects the rollback: the rolled-back-from tag is recorded in
`.pull-deployed`, so the next poll sees it as "deployed but not current"
and leaves your symlink alone. To force a redeploy of the latest release,
delete `.pull-deployed` (and `.pull-failed` if present) and trigger the
poller with `sudo systemctl start flashnotes-deploy-pull.service`.

```bash
ln -sfnT /srv/flashnotes/releases/<previous-tag> /srv/flashnotes/current.next
mv -T /srv/flashnotes/current.next /srv/flashnotes/current
sudo systemctl restart flashnotes-api
curl -fsS http://127.0.0.1:3000/auth/me
```

## After a reboot

Nothing to do: `postgresql.service` starts the auto cluster, Redis and the
API are enabled units, and the API unit orders itself after both. Verify:

```bash
systemctl is-active flashnotes-api redis-server
pg_lsclusters            # flashnotes cluster should be online
curl -fsS http://127.0.0.1:3000/auth/me
```

If something is down, the manual fallback is still:

```bash
/srv/flashnotes/current/scripts/pg.sh start
sudo systemctl start redis-server
sudo systemctl start flashnotes-api
journalctl -u flashnotes-api -n 50 --no-pager
```

## Troubleshooting

- **Site down after a reboot:** check `systemctl is-active flashnotes-api
  redis-server` and `pg_lsclusters`. The usual causes are step 3 not fully
  applied (API/Redis not enabled) or the cluster still `start_conf = manual`
  (step 3b not run — `postgresql.service` skips manual clusters at boot).
- **Workflow fails at checks:** no asset is uploaded; the poller sees the
  latest release with no asset and waits. Fix `master` and cut a new release.
- **Nothing deploys and the poller logs "no deploy asset yet":** the publish
  job has not uploaded (still running, failed, or held at the `production`
  environment approval). Check the workflow run.
- **Permission denied moving the staging release:** the poller cannot move
  `.pull.XXXXXX/staging` into `releases/<tag>` when `releases/` is still
  root-owned (step 1 must chown it to `ubuntu`). Fix with
  `sudo chown ubuntu:ubuntu /srv/flashnotes/releases` and rerun the poller;
  this failure does not latch the tag into `.pull-failed`.
- **Checksum mismatch:** retried on the next polls first — a mismatch can
  be a half-replaced asset pair while a `--clobber` retry is still landing,
  which then heals itself under the same tag. Only after 3 consecutive
  mismatches does the tag land in `.pull-failed`. The old release keeps
  serving throughout; delete `.pull-failed` to force a retry after fixing
  the cause. Read `journalctl -u flashnotes-deploy-pull`.
- **Deploy failure:** the tag lands in `.pull-failed` and is never retried
  automatically; the old release keeps serving. Fix forward with a new
  release, or delete `.pull-failed` to force a retry after fixing the
  cause. Read `journalctl -u flashnotes-deploy-pull`.
- **Migration failure:** the deploy aborts before the flip; the old release
  keeps serving. The release directory is left in place for inspection.
- **Health-check failure:** the script flips `current` back and restarts the
  old release, then exits nonzero. Read `journalctl -u flashnotes-api`.
- **Same tag again:** refused — releases are immutable. A new tag is the fix
  for a bad build, never a redeploy.
- **Pruning:** the deploy keeps the newest 5 releases plus the previous one
  (the rollback target).
- **Unit/sudoers/poller changes** are not part of a release: reinstall them
  manually as in step 3 above. `deploy/deploy.sh` ships inside every
  artifact, so its fixes ride the next release (the poller invokes the
  freshly unpacked release's copy); `pull-release.sh` itself is the
  installed copy and only changes when you reinstall it.
