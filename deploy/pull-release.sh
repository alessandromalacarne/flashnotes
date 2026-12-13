#!/usr/bin/env bash
# Poll the latest GitHub Release and deploy its tarball asset locally.
# The server cannot be reached over SSH, so CI publishes the release asset
# and this script (run by the systemd timer) pulls it: verify the SHA-256,
# unpack into releases/<tag>, then hand off to that release's deploy.sh.
#
# State files in $APP_ROOT:
#   .pull-deployed  last tag this script deployed successfully. If the
#                   latest release matches it but `current` points elsewhere,
#                   a human rolled back manually — respect that lift.
#   .pull-failed    tag whose download, checksum or deploy failed. Never
#                   retried automatically (a newer release supersedes it);
#                   delete the file to force a retry by hand.
set -euo pipefail

APP_ROOT="${FLASHNOTES_APP_ROOT:-/srv/flashnotes}"
REPO="${FLASHNOTES_RELEASE_REPO:-alessandromalacarne/flashnotes}"
API_URL="${FLASHNOTES_GITHUB_API_URL:-https://api.github.com}"
RELEASES="$APP_ROOT/releases"
CURRENT="$APP_ROOT/current"
DEPLOYED_FILE="$APP_ROOT/.pull-deployed"
FAILED_FILE="$APP_ROOT/.pull-failed"

export PATH="$PATH:/usr/local/bin:/usr/bin:/bin"

log() { printf '[pull-release] %s\n' "$*"; }
die() { printf '[pull-release] ERROR: %s\n' "$*" >&2; exit 1; }
# Marking a tag failed is terminal for automated retries (header explains).
fail_tag() {
  printf '%s\n' "$TAG" > "$FAILED_FILE"
  die "$1"
}

mkdir -p "$RELEASES"
exec 9>"$APP_ROOT/.pull.lock"
flock -n 9 || die "another poll is already running"

TMP="$(mktemp -d "$APP_ROOT/.pull.XXXXXX")"
trap 'rm -rf "$TMP"' EXIT

log "checking latest release of $REPO"
curl -fsSL --retry 3 --retry-delay 5 \
  -H "Accept: application/vnd.github+json" \
  -H "X-GitHub-Api-Version: 2022-11-28" \
  "$API_URL/repos/$REPO/releases/latest" -o "$TMP/api.json" \
  || die "latest-release request failed (transient; will retry next poll)"

read -r TAG TAR_URL SHA_URL < <(
  python3 - "$TMP/api.json" <<'PYEOF'
import json, sys
with open(sys.argv[1]) as fh:
    release = json.load(fh)
name = f"flashnotes-{release['tag_name']}.tar.gz"
urls = {a["name"]: a["browser_download_url"] for a in release.get("assets", [])}
print(release["tag_name"], urls.get(name, ""), urls.get(name + ".sha256", ""))
PYEOF
) || die "could not parse the latest-release response (transient; will retry next poll)"

[[ "$TAG" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] || die "invalid tag: '$TAG'"
TAR_NAME="flashnotes-$TAG.tar.gz"
SHA_NAME="$TAR_NAME.sha256"

# The Release is published before the workflow uploads assets, so "no asset
# yet" is a normal waiting state, not an error.
if [ -z "$TAR_URL" ] || [ -z "$SHA_URL" ]; then
  log "release $TAG has no deploy asset yet; waiting for a later poll"
  exit 0
fi

failed_tag="$(cat "$FAILED_FILE" 2>/dev/null || true)"
if [ "$TAG" = "$failed_tag" ]; then
  log "$TAG failed previously (see $FAILED_FILE); skipping until a newer release"
  exit 0
fi

current_tag="$(basename "$(readlink "$CURRENT" 2>/dev/null || true)")"
if [ "$TAG" = "$current_tag" ]; then
  printf '%s\n' "$TAG" > "$DEPLOYED_FILE"
  log "$TAG is already current; nothing to do"
  exit 0
fi

deployed_tag="$(cat "$DEPLOYED_FILE" 2>/dev/null || true)"
if [ "$TAG" = "$deployed_tag" ]; then
  log "$TAG was deployed but current points at ${current_tag:-<none>} (manual rollback); respecting it"
  exit 0
fi

log "downloading $TAR_NAME for $TAG"
curl -fsSL --retry 3 --retry-delay 5 -o "$TMP/$TAR_NAME" "$TAR_URL" \
  || die "tarball download failed (transient; will retry next poll)"
curl -fsSL --retry 3 --retry-delay 5 -o "$TMP/$SHA_NAME" "$SHA_URL" \
  || die "checksum download failed (transient; will retry next poll)"

if ! (cd "$TMP" && sha256sum -c "$SHA_NAME" >/dev/null); then
  fail_tag "checksum mismatch for $TAR_NAME; refusing to deploy $TAG"
fi

mkdir -p "$TMP/staging"
tar -xzf "$TMP/$TAR_NAME" -C "$TMP/staging" \
  || fail_tag "could not unpack $TAR_NAME"
marker="$(cat "$TMP/staging/.flashnotes-release" 2>/dev/null || true)"
[ "$marker" = "$TAG" ] || fail_tag "release marker mismatch in $TAR_NAME (want '$TAG', got '${marker:-none}')"

# Unpack-then-move: a crash mid-extract never leaves a half-written release
# directory for deploy.sh to trip over.
RELEASE="$RELEASES/$TAG"
rm -rf -- "$RELEASE"
mv "$TMP/staging" "$RELEASE"

log "deploying $TAG via its deploy.sh"
if ! bash "$RELEASE/deploy/deploy.sh" "$TAG"; then
  fail_tag "deploy.sh failed for $TAG; previous release kept (fix forward with a new release, or delete $FAILED_FILE to retry)"
fi

printf '%s\n' "$TAG" > "$DEPLOYED_FILE"
rm -f "$FAILED_FILE"
log "pulled and deployed $TAG"
