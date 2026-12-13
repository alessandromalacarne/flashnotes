#!/usr/bin/env bash
# Stubbed test of pull-release.sh: stub curl serves a fixture GitHub API
# response and fixture assets; the fixture tarballs carry a stub deploy.sh.
# Run: bash deploy/pull-release.test.sh
set -u

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(mktemp -d)"
APP_ROOT="$ROOT/app"
ASSETS="$ROOT/assets"
STUB_BIN="$ROOT/stub-bin"
export STUB_LOG="$ROOT/stub.log"
export STUB_ASSETS_DIR="$ASSETS"
export STUB_API_JSON="$ROOT/api.json"
mkdir -p "$APP_ROOT/releases" "$ASSETS" "$STUB_BIN"
: > "$STUB_LOG"

cat > "$STUB_BIN/curl" <<'EOF'
#!/usr/bin/env bash
out=""
url=""
prev=""
for arg in "$@"; do
  if [ "$prev" = "-o" ]; then out="$arg"; fi
  case "$arg" in
    *releases/latest*|*assets.test/*) url="$arg" ;;
  esac
  prev="$arg"
done
case "$url" in
  *releases/latest*)
    [ "${STUB_API_FAIL:-0}" = "1" ] && exit 6
    if [ -n "$out" ]; then cat "$STUB_API_JSON" > "$out"; else cat "$STUB_API_JSON"; fi
    exit 0 ;;
esac
name="$(basename "$url")"
src="$STUB_ASSETS_DIR/$name"
[ -f "$src" ] || exit 22
if [ -n "$out" ]; then cp "$src" "$out"; else cat "$src"; fi
EOF
chmod +x "$STUB_BIN/curl"

# make_asset <tag>: build flashnotes-<tag>.tar.gz (+ .sha256) in $ASSETS.
# The tarball's deploy/deploy.sh stub logs and flips `current` on success.
make_asset() {
  local tag="$1" staging="$ROOT/staging-$1"
  mkdir -p "$staging/api/dist" "$staging/api/node_modules/.bin" "$staging/web/dist" \
    "$staging/core/dist" "$staging/scripts" "$staging/deploy"
  printf '%s\n' "$tag" > "$staging/.flashnotes-release"
  touch "$staging/api/dist/main.js" "$staging/web/dist/index.html" "$staging/core/dist/index.js"
  printf '#!/bin/sh\nexit 0\n' > "$staging/scripts/pg.sh"
  printf '#!/bin/sh\necho "manual" >> "%s"\n' "$STUB_LOG" > "$staging/deploy/deploy.sh"
  cat > "$staging/deploy/deploy.sh" <<EOF2
#!/usr/bin/env bash
echo "deploy \$1" >> "$STUB_LOG"
if [ -f "$ROOT/deploy-exit" ]; then exit "\$(cat "$ROOT/deploy-exit")"; fi
ln -sfnT "$APP_ROOT/releases/\$1" "$APP_ROOT/current"
EOF2
  chmod +x "$staging/scripts/pg.sh" "$staging/deploy/deploy.sh"
  tar -czf "$ASSETS/flashnotes-$tag.tar.gz" -C "$staging" .
  (cd "$ASSETS" && sha256sum "flashnotes-$tag.tar.gz" > "flashnotes-$tag.tar.gz.sha256")
  rm -rf "$staging"
}

# make_api <tag> <asset-name...> ; with no assets the release looks unpublished-yet.
make_api() {
  local tag="$1"; shift
  TAG="$tag" python3 - "$@" > "$STUB_API_JSON" <<'PYEOF'
import json, os, sys
assets = [
    {"name": n, "browser_download_url": f"http://assets.test/{n}"}
    for n in sys.argv[1:]
]
print(json.dumps({"tag_name": os.environ["TAG"], "assets": assets}))
PYEOF
}

run_pull() {
  env \
    FLASHNOTES_APP_ROOT="$APP_ROOT" \
    FLASHNOTES_RELEASE_REPO="testowner/testrepo" \
    FLASHNOTES_GITHUB_API_URL="http://api.test" \
    PATH="$STUB_BIN:$PATH" \
    bash "$SCRIPT_DIR/pull-release.sh"
}

failures=0
check() { if [ "$2" -eq 0 ]; then echo "ok - $1"; else echo "FAIL - $1"; failures=$((failures + 1)); fi; }
current_is() { [ "$(readlink "$APP_ROOT/current" 2>/dev/null || true)" = "$APP_ROOT/releases/$1" ]; }
deploy_calls() { grep -c '^deploy ' "$STUB_LOG" || true; }

# 1. Happy path: latest release with assets deploys.
make_asset v1.0.0
make_api v1.0.0 flashnotes-v1.0.0.tar.gz flashnotes-v1.0.0.tar.gz.sha256
run_pull >/dev/null 2>&1; rc=$?
check "happy path exits 0" "$rc"
current_is v1.0.0; check "happy path flips current" $?
[ "$(cat "$APP_ROOT/.pull-deployed" 2>/dev/null)" = "v1.0.0" ]; check "deployed state recorded" $?

# 2. Already current: no redeploy.
before="$(deploy_calls)"
run_pull >/dev/null 2>&1; rc=$?
check "up-to-date exits 0" "$rc"
[ "$(deploy_calls)" = "$before" ]; check "up-to-date does not redeploy" $?

# 3. Manual rollback is respected: current moved to v0 by hand, latest is
#    still the recorded-deployed v1.0.0, so the poller must not redeploy it.
mkdir -p "$APP_ROOT/releases/v0.0.0"
ln -sfnT "$APP_ROOT/releases/v0.0.0" "$APP_ROOT/current"
run_pull >/dev/null 2>&1; rc=$?
check "manual rollback exits 0" "$rc"
[ "$(deploy_calls)" = "$before" ]; check "manual rollback is not overridden" $?
current_is v0.0.0; check "manual rollback target kept" $?
ln -sfnT "$APP_ROOT/releases/v1.0.0" "$APP_ROOT/current"

# 4. Release published but asset not uploaded yet: wait, no failure state.
make_api v2.0.0
run_pull >/dev/null 2>&1; rc=$?
check "missing asset exits 0 (wait)" "$rc"
[ ! -e "$APP_ROOT/.pull-failed" ]; check "missing asset records no failure" $?
[ "$(deploy_calls)" = "$before" ]; check "missing asset does not deploy" $?

# 5. Checksum mismatch: a mismatch can be a half-replaced asset pair while
#    a `--clobber` retry is still landing, so it is transient at first; a
#    corrected pair under the same tag deploys and clears the count.
make_asset v3.0.0
printf '%s  %s\n' "0000000000000000000000000000000000000000000000000000000000000000" "flashnotes-v3.0.0.tar.gz" > "$ASSETS/flashnotes-v3.0.0.tar.gz.sha256"
make_api v3.0.0 flashnotes-v3.0.0.tar.gz flashnotes-v3.0.0.tar.gz.sha256
run_pull >/dev/null 2>&1; rc=$?
[ "$rc" -ne 0 ]; check "checksum mismatch exits nonzero" $?
[ ! -e "$APP_ROOT/.pull-failed" ]; check "first checksum mismatch does not latch failed tag" $?
current_is v1.0.0; check "checksum mismatch keeps current" $?
run_pull >/dev/null 2>&1; rc=$?
[ "$rc" -ne 0 ]; check "second checksum mismatch exits nonzero" $?
[ ! -e "$APP_ROOT/.pull-failed" ]; check "second checksum mismatch does not latch failed tag" $?
(cd "$ASSETS" && sha256sum "flashnotes-v3.0.0.tar.gz" > "flashnotes-v3.0.0.tar.gz.sha256")
run_pull >/dev/null 2>&1; rc=$?
check "corrected checksum deploys same tag" "$rc"
current_is v3.0.0; check "corrected checksum flips current" $?
[ "$(cat "$APP_ROOT/.pull-deployed" 2>/dev/null)" = "v3.0.0" ]; check "corrected checksum records deployed tag" $?
[ ! -e "$APP_ROOT/.pull-failed" ]; check "corrected checksum records no failed tag" $?
[ ! -e "$APP_ROOT/.pull-checksum-failures" ]; check "matching checksum clears mismatch count" $?

# 5b. Three consecutive checksum mismatches latch the tag failed.
make_asset v4.0.0
printf '%s  %s\n' "0000000000000000000000000000000000000000000000000000000000000000" "flashnotes-v4.0.0.tar.gz" > "$ASSETS/flashnotes-v4.0.0.tar.gz.sha256"
make_api v4.0.0 flashnotes-v4.0.0.tar.gz flashnotes-v4.0.0.tar.gz.sha256
run_pull >/dev/null 2>&1; rc=$?
[ "$rc" -ne 0 ]; check "latched-tag first mismatch exits nonzero" $?
run_pull >/dev/null 2>&1; rc=$?
[ "$rc" -ne 0 ]; check "latched-tag second mismatch exits nonzero" $?
[ ! -e "$APP_ROOT/.pull-failed" ]; check "latched-tag second mismatch does not latch" $?
# A newer tag starts its own count instead of inheriting v4.0.0's two.
make_asset v4.0.1
printf '%s  %s\n' "0000000000000000000000000000000000000000000000000000000000000000" "flashnotes-v4.0.1.tar.gz" > "$ASSETS/flashnotes-v4.0.1.tar.gz.sha256"
make_api v4.0.1 flashnotes-v4.0.1.tar.gz flashnotes-v4.0.1.tar.gz.sha256
run_pull >/dev/null 2>&1; rc=$?
[ "$rc" -ne 0 ]; check "new-tag first mismatch exits nonzero" $?
[ ! -e "$APP_ROOT/.pull-failed" ]; check "mismatch count resets for a new tag" $?
run_pull >/dev/null 2>&1; rc=$?
[ ! -e "$APP_ROOT/.pull-failed" ]; check "new-tag second mismatch does not latch" $?
run_pull >/dev/null 2>&1; rc=$?
[ "$rc" -ne 0 ]; check "third checksum mismatch exits nonzero" $?
[ "$(cat "$APP_ROOT/.pull-failed" 2>/dev/null)" = "v4.0.1" ]; check "third checksum mismatch latches failed tag" $?
[ ! -e "$APP_ROOT/.pull-checksum-failures" ]; check "latching clears mismatch count" $?
current_is v3.0.0; check "latched checksum mismatch keeps current" $?
before="$(deploy_calls)"
run_pull >/dev/null 2>&1; rc=$?
check "failed tag rerun exits 0 (skip)" "$rc"
[ "$(deploy_calls)" = "$before" ]; check "failed tag is not retried" $?

# 6. Deploy failure (stub deploy.sh exits 1): mark failed, keep current.
printf '1\n' > "$ROOT/deploy-exit"
make_asset v5.0.0
make_api v5.0.0 flashnotes-v5.0.0.tar.gz flashnotes-v5.0.0.tar.gz.sha256
run_pull >/dev/null 2>&1; rc=$?
[ "$rc" -ne 0 ]; check "deploy failure exits nonzero" $?
[ "$(cat "$APP_ROOT/.pull-failed" 2>/dev/null)" = "v5.0.0" ]; check "deploy failure records failed tag" $?
current_is v3.0.0; check "deploy failure keeps current" $?
rm -f "$ROOT/deploy-exit"

# 7. A newer release supersedes the failed tag and clears the failure state.
make_asset v6.0.0
make_api v6.0.0 flashnotes-v6.0.0.tar.gz flashnotes-v6.0.0.tar.gz.sha256
run_pull >/dev/null 2>&1; rc=$?
check "newer release exits 0" "$rc"
current_is v6.0.0; check "newer release deploys" $?
[ ! -e "$APP_ROOT/.pull-failed" ]; check "success clears failed state" $?

# 8. API unreachable: transient error, no failed state recorded.
make_api v7.0.0 flashnotes-v7.0.0.tar.gz
STUB_API_FAIL=1 run_pull >/dev/null 2>&1; rc=$?
[ "$rc" -ne 0 ]; check "API failure exits nonzero" $?
[ ! -e "$APP_ROOT/.pull-failed" ]; check "API failure records no failed tag" $?

rm -rf "$ROOT"
if [ "$failures" -gt 0 ]; then echo "$failures failure(s)"; exit 1; fi
echo "all pull-release.sh tests passed"
