#!/usr/bin/env bash
# Stubbed test of pg.sh cluster auto-start: pg_createcluster/pg_lsclusters/
# pg_ctlcluster/psql/sudo are stubs, and the copied pg.sh has its
# /etc/postgresql prefix redirected into the temp root.
# Boot persistence (#113) needs the cluster start-conf=auto so that
# postgresql.service starts it at boot. New clusters must be created auto;
# a pre-existing manual cluster is flipped by the one-time operator step in
# DEPLOY.md step 3 (no NOPASSWD sed entry — visudo rejects the pattern).
# Run: bash scripts/pg-autostart.test.sh
set -u

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(mktemp -d)"
export PGCONF="$ROOT/etc/postgresql"
export PGVER=17
STUB_BIN="$ROOT/stub-bin"
mkdir -p "$STUB_BIN" "$PGCONF"
sed "s|/etc/postgresql|$PGCONF|g" "$SCRIPT_DIR/pg.sh" > "$ROOT/pg.sh"

cat > "$STUB_BIN/pg_createcluster" <<'EOF'
#!/usr/bin/env bash
version="$1"; cluster="$2"; shift 2
mode="auto"
for arg in "$@"; do
  case "$arg" in --start-conf=*) mode="${arg#--start-conf=}" ;; esac
done
mkdir -p "$PGCONF/$version/$cluster"
printf 'start_conf = %s\n' "$mode" > "$PGCONF/$version/$cluster/start.conf"
EOF
cat > "$STUB_BIN/pg_lsclusters" <<'EOF'
#!/bin/sh
echo "17 flashnotes 5432 online /etc/postgresql/17/flashnotes"
EOF
cat > "$STUB_BIN/pg_ctlcluster" <<'EOF'
#!/bin/sh
exit 0
EOF
cat > "$STUB_BIN/psql" <<'EOF'
#!/bin/sh
echo 1
EOF
cat > "$STUB_BIN/sudo" <<'EOF'
#!/bin/sh
exec "$@"
EOF
chmod +x "$STUB_BIN"/*

run_pg() {
  env PGVER=17 PATH="$STUB_BIN:$PATH" bash "$ROOT/pg.sh" start >/dev/null 2>&1
}

failures=0
check() { if [ "$2" -eq 0 ]; then echo "ok - $1"; else echo "FAIL - $1"; failures=$((failures + 1)); fi; }
start_conf_is() { grep -Eq "^start_conf[[:space:]]*=[[:space:]]*$1[[:space:]]*$" "$PGCONF/17/flashnotes/start.conf"; }

# Fresh cluster: created directly with auto.
run_pg
check "fresh cluster: pg.sh start succeeds" "$?"
start_conf_is auto; check "fresh cluster created with auto" $?

# Sudoers must cover exactly the privileged pg.sh invocations: cluster name
# and verb pinned, PostgreSQL versions enumerated (14-18) instead of
# wildcarded — sudo-rs, Ubuntu 26.04's default sudo, rejects wildcards in
# command arguments, and pg.sh detects the version from /usr/lib/postgresql.
# The only wildcard left is pg_createcluster's trailing *, covering the
# optional --port and -- --auth=trust -U postgres suffix. The reset path
# needs pg_dropcluster too. Checks below pin the PGVER=17 entries.
SUDOERS="$SCRIPT_DIR/../deploy/flashnotes.sudoers"
if command -v visudo >/dev/null 2>&1; then
  visudo -cf "$SUDOERS"; check "sudoers parses" $?
fi
grep -Fq '/usr/bin/pg_ctlcluster 17 flashnotes start' "$SUDOERS"; check "sudoers allows pg_ctlcluster start" $?
grep -Fq '/usr/bin/pg_ctlcluster 17 flashnotes stop' "$SUDOERS"; check "sudoers allows pg_ctlcluster stop" $?
grep -Fq '/usr/bin/pg_createcluster 17 flashnotes --start-conf=auto *' "$SUDOERS"; check "sudoers allows pg_createcluster auto" $?
grep -Fq '/usr/bin/pg_dropcluster --stop 17 flashnotes' "$SUDOERS"; check "sudoers allows pg_dropcluster reset" $?
grep -Eq '/usr/bin/pg_(ctl|create|drop)cluster \*' "$SUDOERS"; [ $? -ne 0 ]; check "sudoers has no version wildcard entries" $?

rm -rf "$ROOT"
if [ "$failures" -gt 0 ]; then echo "$failures failure(s)"; exit 1; fi
echo "all pg-autostart tests passed"
