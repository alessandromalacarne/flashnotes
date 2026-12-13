#!/usr/bin/env bash
# Stubbed end-to-end test of deploy.sh: no systemd, no network, no database.
# Run: bash deploy/deploy.test.sh
set -u

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(mktemp -d)"
STUB_BIN="$ROOT/stub-bin"
export STUB_LOG="$ROOT/stub.log"
mkdir -p "$STUB_BIN" "$ROOT/releases"
: > "$STUB_LOG"

cat > "$STUB_BIN/sudo" <<'EOF'
#!/bin/sh
exec "$@"
EOF
cat > "$STUB_BIN/systemctl" <<'EOF'
#!/bin/sh
echo "systemctl $*" >> "$STUB_LOG"
case " $* " in
  *" is-active "*) exit "${STUB_ACTIVE:-0}" ;;
esac
exit "${STUB_SYSTEMCTL_EXIT:-0}"
EOF
cat > "$STUB_BIN/curl" <<'EOF'
#!/bin/sh
echo "curl $*" >> "$STUB_LOG"
exit "${STUB_CURL_EXIT:-0}"
EOF
cat > "$STUB_BIN/redis-cli" <<'EOF'
#!/bin/sh
echo "redis-cli $*" >> "$STUB_LOG"
echo PONG
EOF
chmod +x "$STUB_BIN"/*

cat > "$ROOT/api.env" <<'EOF'
DATABASE_URL=postgresql://postgres@127.0.0.1:5432/flashnotes
REDIS_URL=redis://127.0.0.1:6379
EOF

make_release() {
  local tag="$1" d="$ROOT/releases/$1"
  mkdir -p "$d/api/dist" "$d/api/node_modules/.bin" "$d/web/dist" "$d/core/dist" "$d/scripts"
  printf '%s\n' "$tag" > "$d/.flashnotes-release"
  touch "$d/api/dist/main.js" "$d/web/dist/index.html" "$d/core/dist/index.js"
  printf '#!/bin/sh\necho "prisma $*" >> "%s"\nexit "${STUB_PRISMA_EXIT:-0}"\n' "$STUB_LOG" > "$d/api/node_modules/.bin/prisma"
  printf '#!/bin/sh\necho "pg.sh $*" >> "%s"\nexit "${STUB_PG_EXIT:-0}"\n' "$STUB_LOG" > "$d/scripts/pg.sh"
  chmod +x "$d/api/node_modules/.bin/prisma" "$d/scripts/pg.sh"
}

run_deploy() {
  env \
    FLASHNOTES_APP_ROOT="$ROOT" \
    FLASHNOTES_ENV_FILE="$ROOT/api.env" \
    FLASHNOTES_HEALTH_TRIES=2 \
    FLASHNOTES_KEEP_RELEASES=2 \
    SUDO="$STUB_BIN/sudo" \
    STUB_PRISMA_EXIT="${STUB_PRISMA_EXIT:-0}" \
    STUB_CURL_EXIT="${STUB_CURL_EXIT:-0}" \
    STUB_PG_EXIT="${STUB_PG_EXIT:-0}" \
    PATH="$STUB_BIN:$PATH" \
    bash "$SCRIPT_DIR/deploy.sh" "$1"
}

failures=0
check() { # check <name> <condition-result>
  if [ "$2" -eq 0 ]; then echo "ok - $1"; else echo "FAIL - $1"; failures=$((failures + 1)); fi
}
current_is() { [ "$(readlink "$ROOT/current" 2>/dev/null || true)" = "$ROOT/releases/$1" ]; }

make_release v1.0.0
run_deploy v1.0.0 >/dev/null 2>&1; rc=$?
check "happy path exits 0" "$rc"
current_is v1.0.0; check "happy path flips current" $?
grep -q "pg.sh start" "$STUB_LOG"; check "postgres ensured" $?
grep -q "systemctl start redis-server" "$STUB_LOG"; check "redis ensured" $?
grep -q "prisma migrate deploy" "$STUB_LOG"; check "migrations ran" $?
grep -q "systemctl restart flashnotes-api" "$STUB_LOG"; check "api restarted" $?

make_release v1.1.0
STUB_PRISMA_EXIT=1 run_deploy v1.1.0 >/dev/null 2>&1; rc=$?
[ "$rc" -ne 0 ]; check "migration failure exits nonzero" $?
current_is v1.0.0; check "migration failure keeps old release" $?

make_release v1.2.0
STUB_CURL_EXIT=1 run_deploy v1.2.0 >/dev/null 2>&1; rc=$?
[ "$rc" -ne 0 ]; check "health failure exits nonzero" $?
current_is v1.0.0; check "health failure rolls back" $?

for old in v0.1.0 v0.2.0 v0.3.0; do
  make_release "$old"
done
touch -t 202001010000 "$ROOT/releases/v0.1.0"
touch -t 202001020000 "$ROOT/releases/v0.2.0"
touch -t 202001030000 "$ROOT/releases/v0.3.0"
make_release v1.3.0
run_deploy v1.3.0 >/dev/null 2>&1; rc=$?
check "deploy after failures exits 0" "$rc"
current_is v1.3.0; check "new release flipped" $?
[ ! -d "$ROOT/releases/v0.1.0" ]; check "oldest release pruned" $?
[ -d "$ROOT/releases/v1.0.0" ]; check "previous release kept for rollback" $?

# Previous release kept outside the budget: with prev (v1.3.0) second-newest,
# KEEP_RELEASES=2 keeps v1.4.0 + v1.2.0 in budget and v1.3.0 on top of that.
make_release v1.4.0
run_deploy v1.4.0 >/dev/null 2>&1; rc=$?
check "prune-budget deploy exits 0" "$rc"
current_is v1.4.0; check "prune-budget deploy flips current" $?
[ -d "$ROOT/releases/v1.3.0" ]; check "previous release kept outside prune budget" $?
[ -d "$ROOT/releases/v1.2.0" ]; check "third-newest kept (prev outside budget)" $?
[ ! -d "$ROOT/releases/v1.1.0" ]; check "older releases pruned beyond budget" $?

make_release v9.9.9
printf 'v0.0.0\n' > "$ROOT/releases/v9.9.9/.flashnotes-release"
run_deploy v9.9.9 >/dev/null 2>&1; rc=$?
[ "$rc" -ne 0 ]; check "marker mismatch refused" $?
current_is v1.4.0; check "marker mismatch keeps current" $?

rm -rf "$ROOT"
if [ "$failures" -gt 0 ]; then
  echo "$failures failure(s)"
  exit 1
fi
echo "all deploy.sh tests passed"
