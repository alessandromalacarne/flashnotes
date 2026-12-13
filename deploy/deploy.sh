#!/usr/bin/env bash
# Deploy one unpacked release: /srv/flashnotes/releases/<tag> must already
# exist (the workflow extracts the tarball there). Migrations run before the
# symlink flip, so a failed migration leaves the old release serving. After
# the flip, a failed health check flips back and restarts the old release.
# Rollback never undoes a migration — keep migrations expand-compatible.
set -euo pipefail

TAG="${1:-}"
APP_ROOT="${FLASHNOTES_APP_ROOT:-/srv/flashnotes}"
ENV_FILE="${FLASHNOTES_ENV_FILE:-/etc/flashnotes/api.env}"
SERVICE="${FLASHNOTES_SERVICE:-flashnotes-api}"
REDIS_SERVICE="${FLASHNOTES_REDIS_SERVICE:-redis-server}"
KEEP_RELEASES="${FLASHNOTES_KEEP_RELEASES:-5}"
HEALTH_URL="${FLASHNOTES_HEALTH_URL:-http://127.0.0.1:3000/auth/me}"
HEALTH_TRIES="${FLASHNOTES_HEALTH_TRIES:-15}"
SUDO="${SUDO:-sudo}"
RELEASES="$APP_ROOT/releases"
RELEASE="$RELEASES/$TAG"
CURRENT="$APP_ROOT/current"

export PATH="$PATH:/usr/local/bin:/usr/bin:/bin"

log() { printf '[deploy] %s\n' "$*"; }
die() { printf '[deploy] ERROR: %s\n' "$*" >&2; exit 1; }

[[ "$TAG" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] || die "invalid tag: '$TAG'"
mkdir -p "$RELEASES"
exec 9>"$APP_ROOT/.deploy.lock"
flock -n 9 || die "another deploy is already running"

[ -d "$RELEASE" ] || die "release directory missing: $RELEASE"
marker="$(cat "$RELEASE/.flashnotes-release" 2>/dev/null || true)"
[ "$marker" = "$TAG" ] || die "release marker mismatch (want '$TAG', got '${marker:-none}')"
for f in api/dist/main.js api/node_modules/.bin/prisma web/dist/index.html core/dist/index.js scripts/pg.sh; do
  [ -e "$RELEASE/$f" ] || die "release tree incomplete: missing $f"
done

prev_target="$(readlink "$CURRENT" || true)"
[ "$prev_target" != "$RELEASE" ] || die "$TAG is already the active release; releases are immutable"
case "$prev_target" in
  /*) prev_abs="$prev_target" ;;
  "") prev_abs="" ;;
  *) prev_abs="$APP_ROOT/$prev_target" ;;
esac

[ -f "$ENV_FILE" ] || die "env file missing: $ENV_FILE"
set -a
# shellcheck disable=SC1090
. "$ENV_FILE"
set +a
: "${DATABASE_URL:?DATABASE_URL is not set in $ENV_FILE}"

log "ensuring PostgreSQL and Redis are up"
"$RELEASE/scripts/pg.sh" start || die "PostgreSQL failed to start"
$SUDO systemctl start "$REDIS_SERVICE" || die "failed to start $REDIS_SERVICE"
if [ -n "${REDIS_URL:-}" ]; then
  pong="$(redis-cli -u "$REDIS_URL" ping 2>/dev/null || true)"
  [ "$pong" = "PONG" ] || die "Redis unreachable at REDIS_URL"
fi

log "running migrations for $TAG"
(cd "$RELEASE/api" && ./node_modules/.bin/prisma migrate deploy) \
  || die "migrations failed; previous release is still serving"

flip_to() {
  local target="$1"
  if [ -z "$target" ]; then
    rm -f "$CURRENT"
  else
    ln -sfnT "$target" "$CURRENT.next.$$"
    mv -T "$CURRENT.next.$$" "$CURRENT"
  fi
}

rollback() {
  log "rolling back to ${prev_abs:-<none>}"
  flip_to "$prev_abs"
  if [ -n "$prev_abs" ]; then
    $SUDO systemctl restart "$SERVICE" || true
  else
    $SUDO systemctl stop "$SERVICE" || true
  fi
}

health_check() {
  local i
  for i in $(seq 1 "$HEALTH_TRIES"); do
    if curl -fsS --max-time 3 "$HEALTH_URL" >/dev/null 2>&1 \
      && systemctl is-active --quiet "$SERVICE"; then
      return 0
    fi
    sleep 2
  done
  return 1
}

log "switching current -> $TAG"
flip_to "$RELEASE"
if ! $SUDO systemctl restart "$SERVICE"; then
  rollback
  die "service restart failed; rolled back"
fi
if ! health_check; then
  rollback
  die "health check failed against $HEALTH_URL; rolled back"
fi

log "pruning old releases (keeping $KEEP_RELEASES plus the previous one)"
kept=0
while IFS= read -r dir; do
  if [ -n "$prev_abs" ] && [ "$dir" = "$prev_abs" ]; then
    # Rollback target: always kept, and outside the $KEEP_RELEASES budget
    # (the new release itself counts toward the budget).
    continue
  elif [ "$kept" -lt "$KEEP_RELEASES" ]; then
    kept=$((kept + 1))
  else
    log "removing $dir"
    rm -rf -- "$dir"
  fi
done < <(find "$RELEASES" -mindepth 1 -maxdepth 1 -type d -printf '%T@ %p\n' | sort -nr | cut -d' ' -f2-)

log "deployed $TAG (previous: ${prev_abs:-none})"
