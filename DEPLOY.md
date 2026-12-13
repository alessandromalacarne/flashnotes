# Deploying flashnotes

Production deploys automatically when release-please publishes a release on
`master`: the workflow runs the audit + mido gate, builds `core`/`api`/`web`
on the runner, ships a versioned tarball to the server over SSH, and the
server migrates, flips a symlink, restarts the API, and health-checks it —
rolling back if the check fails. Nothing builds on the server.

Scope is **deploy-only**: nothing is enabled at boot. After a reboot, the
manual-start procedure below still applies.

## Topology and paths

```text
browser ──HTTPS──▶ nginx (existing config, unchanged)
                     ├── /      → /var/www/flashnotes (symlink, see below)
                     └── /api/  → http://127.0.0.1:3000/ (NestJS API)
                                        ├── PostgreSQL (pg_createcluster cluster "flashnotes")
                                        └── Redis (systemd redis-server, sessions)
```

| Path                                      | Meaning                                                        |
| ----------------------------------------- | -------------------------------------------------------------- |
| `/srv/flashnotes/releases/<tag>/`         | One unpacked release: `core/`, `api/`, `web/dist`, `scripts/`, `deploy/` |
| `/srv/flashnotes/current`                 | Symlink to the active release                                  |
| `/etc/flashnotes/api.env`                 | API environment (`DATABASE_URL`, `REDIS_URL`, `NODE_ENV=production`), mode `0600` |
| `/etc/systemd/system/flashnotes-api.service` | API unit; `WorkingDirectory=/srv/flashnotes/current/api`   |
| `/etc/sudoers.d/flashnotes`               | Scoped NOPASSWD sudo for `ubuntu` (restart API, start Redis, pg cluster ops) |
| `/var/www/flashnotes`                     | After cutover: symlink to `/srv/flashnotes/current/web/dist`   |

The release keeps the repository layout because `api` resolves
`@flashnotes/core` through a relative `file:../core` symlink in
`node_modules`. `prisma` is a production dependency so `migrate deploy` works
from the pruned artifact. Prisma engines are the `ubuntu-latest` (x86_64,
glibc) builds — the server must match that platform.

## One-time setup on the server

Prerequisites: Node 24 at the path systemd will use (`command -v node`;
the shipped unit assumes `/usr/bin/node` — adjust `ExecStart` if yours
differs), PostgreSQL cluster and `redis-server` already working as today.

```bash
# 1. Directories
sudo mkdir -p /srv/flashnotes/releases /etc/flashnotes
sudo chown ubuntu:ubuntu /srv/flashnotes

# 2. Environment (values migrated from the old api/.env; URL-encode passwords)
sudo install -m 600 -o ubuntu -g ubuntu /dev/null /etc/flashnotes/api.env
sudoedit /etc/flashnotes/api.env   # DATABASE_URL=..., REDIS_URL=..., NODE_ENV=production

# 3. Unit + sudoers (from a repo checkout). Do NOT `systemctl enable` the unit.
sudo install -m 644 deploy/flashnotes-api.service /etc/systemd/system/flashnotes-api.service
sudo install -m 440 deploy/flashnotes.sudoers /etc/sudoers.d/flashnotes
sudo visudo -cf /etc/sudoers.d/flashnotes
sudo systemctl daemon-reload
sudo -l -U ubuntu   # sanity check the scoped sudo rights

# 4. Stop the manually-run API process. Leave PostgreSQL and Redis running.
```

GitHub repository secrets (Environment `production` is created on first use):

- `DEPLOY_HOST` — server hostname/IP.
- `DEPLOY_SSH_KEY` — private key whose public half is in `ubuntu`'s
  `authorized_keys`.
- Optional `DEPLOY_PORT` (default `22`) and repository variable `DEPLOY_URL`
  (default `https://flashnotes.app`, used for the post-deploy check).

## First deploy and web-root cutover

Merging the release-please PR triggers the full pipeline automatically. When
it finishes, the API is already served from the release and restarted by
systemd. One manual step remains for the web app — it still sits in the old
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
expand-compatible (the standing discipline for new migrations).

```bash
ln -sfnT /srv/flashnotes/releases/<previous-tag> /srv/flashnotes/current.next
mv -T /srv/flashnotes/current.next /srv/flashnotes/current
sudo systemctl restart flashnotes-api
curl -fsS http://127.0.0.1:3000/auth/me
```

## After a reboot (manual, by design)

```bash
/srv/flashnotes/current/scripts/pg.sh start
sudo systemctl start redis-server
sudo systemctl start flashnotes-api
```

## Troubleshooting

- **Workflow fails at checks:** nothing was shipped; fix `master` and cut a
  new release.
- **Migration failure:** the deploy aborts before the flip; the old release
  keeps serving. The release directory is left in place for inspection.
- **Health-check failure:** the script flips `current` back and restarts the
  old release, then exits nonzero. Read `journalctl -u flashnotes-api`.
- **Same tag again:** refused — releases are immutable. A new tag is the fix
  for a bad build, never a redeploy.
- **Pruning:** the deploy keeps the newest 5 releases plus the previous one
  (the rollback target).
- **Unit/sudoers changes** are not part of a release: reinstall them manually
  as in step 3 above. `deploy/deploy.sh` itself ships inside every artifact,
  so script fixes ride the next release.
