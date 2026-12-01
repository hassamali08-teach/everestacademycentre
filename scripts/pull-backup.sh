#!/usr/bin/env bash
# Copies the server's backups into ./backups on this machine (ignored by git).
#   bash scripts/pull-backup.sh          take a fresh backup on the server, then copy everything new
#   bash scripts/pull-backup.sh --copy   only copy what the nightly job already made
# The folder holds student data. Keep this laptop's disk encrypted and do not share the folder.
set -euo pipefail
HOST=averroes-vps
SRC=/var/backups/everest
DEST="$(cd "$(dirname "$0")/.." && pwd)/backups"
mkdir -p "$DEST/db" "$DEST/uploads"
if [ "${1:-}" != "--copy" ]; then ssh "$HOST" /opt/everest-db/backup.sh; fi
# Database dumps: copy any this machine does not have yet (existing local copies are never deleted).
for f in $(ssh "$HOST" "ls $SRC/db"); do
  [ -f "$DEST/db/$f" ] || scp -q "$HOST:$SRC/db/$f" "$DEST/db/$f"
done
# Uploaded files: add new ones.
ssh "$HOST" "tar -C $SRC/uploads -cf - ." | tar -C "$DEST/uploads" -xf - --skip-old-files
ssh "$HOST" "cat $SRC/last-success" > "$DEST/last-success"
# Check each local dump against the server's checksum.
ssh "$HOST" "cd $SRC/db && sha256sum everest-*.dump" | (cd "$DEST/db" && sha256sum -c --quiet -) && echo "checksums match"
echo "backups in $DEST: $(ls "$DEST/db" | wc -l) database dump(s), $(find "$DEST/uploads" -type f | wc -l) uploaded file(s), server last success $(cat "$DEST/last-success")"
