#!/usr/bin/env bash
# Proves the newest backup can really be restored: loads it into a scratch database,
# compares row counts with the live database, then removes the scratch database.
# The live database is only read.  Usage:  sudo /opt/everest-db/restore-test.sh [dump-file]
set -euo pipefail
C=everest-postgres
DUMP=${1:-$(ls -t /var/backups/everest/db/everest-*.dump | head -1)}
psqlc() { docker exec -i "$C" psql -U everest -v ON_ERROR_STOP=1 -At "$@"; }
echo "restoring $(basename "$DUMP") into scratch database everest_restore_test"
psqlc -d postgres -c 'DROP DATABASE IF EXISTS everest_restore_test' -c 'CREATE DATABASE everest_restore_test' > /dev/null
trap 'psqlc -d postgres -c "DROP DATABASE IF EXISTS everest_restore_test" > /dev/null' EXIT
docker exec -i "$C" pg_restore -U everest -d everest_restore_test --no-owner --exit-on-error < "$DUMP"
FAIL=0
for t in User School Student Staff Subject Invoice Payment Homework HomeworkSubmission StudyMaterial AuditLog; do
  live=$(psqlc -d everest -c "SELECT count(*) FROM \"$t\"")
  back=$(psqlc -d everest_restore_test -c "SELECT count(*) FROM \"$t\"")
  # Rows added since the dump was taken are expected; fewer rows than the dump held are not.
  if [ "$back" -gt "$live" ] || { [ "$back" -eq 0 ] && [ "$live" -gt 0 ]; }; then mark=MISMATCH; FAIL=1; else mark=ok; fi
  printf '%-20s live=%-6s restored=%-6s %s\n' "$t" "$live" "$back" "$mark"
done
if [ "$FAIL" = 1 ]; then echo "RESTORE TEST FAILED"; exit 1; fi
echo "RESTORE TEST PASSED"
