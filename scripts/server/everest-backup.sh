#!/usr/bin/env bash
# Nightly backup of the Everest school system. Installed on the VPS at /opt/everest-db/backup.sh
# and run by /etc/cron.d/everest-backup. Run by hand any time:  sudo /opt/everest-db/backup.sh
#
# What it keeps, under /var/backups/everest (root only):
#   db/everest-YYYYMMDD-HHMM.dump   one database dump per run. Daily dumps are kept 14 days,
#                                   Sunday dumps 8 weeks, first-of-month dumps 12 months.
#   uploads/                        a copy of every uploaded file. Uploaded files never change
#                                   and are never removed from this copy, so a file deleted or
#                                   lost in the live folder can still be recovered here.
#   last-success                    time of the last run that fully succeeded.
set -euo pipefail

DEST=/var/backups/everest
UPLOADS=/home/everestweb/htdocs/everest.148-230-109-43.sslip.io/shared/uploads
CONTAINER=everest-postgres
STAMP=$(date -u +%Y%m%d-%H%M)
DUMP="$DEST/db/everest-$STAMP.dump"
log() { echo "$(date -u +%FT%TZ) $*"; }
trap 'log "BACKUP FAILED at line $LINENO"; rm -f "$DUMP.partial"' ERR

umask 077
mkdir -p "$DEST/db" "$DEST/uploads"

# Stop before filling the disk: the server has little free space.
FREE_MB=$(df -Pm "$DEST" | awk 'NR==2 {print $4}')
if [ "$FREE_MB" -lt 2048 ]; then log "BACKUP FAILED: only ${FREE_MB} MB free on disk"; exit 1; fi

# 1. Database: a consistent snapshot in PostgreSQL's custom format (compressed, restorable table by table).
docker exec "$CONTAINER" pg_dump -U everest -Fc everest > "$DUMP.partial"
# A dump that cannot be listed is not a backup. Check it before trusting it.
docker exec -i "$CONTAINER" pg_restore --list < "$DUMP.partial" > /dev/null
TABLES=$(docker exec -i "$CONTAINER" pg_restore --list < "$DUMP.partial" | grep -c "TABLE DATA" || true)
if [ "$TABLES" -lt 20 ]; then log "BACKUP FAILED: dump lists only $TABLES tables"; exit 1; fi
mv "$DUMP.partial" "$DUMP"

# 2. Uploaded files: copy anything new. Nothing is ever deleted from the backup copy.
if [ -d "$UPLOADS" ]; then rsync -a "$UPLOADS/" "$DEST/uploads/"; fi

# 3. Thin out old dumps: keep 14 days of dailies, 8 weeks of Sundays, 12 months of firsts.
NOW=$(date -u +%s)
for f in "$DEST"/db/everest-*.dump; do
  d=$(basename "$f" | sed -E 's/everest-([0-9]{8})-.*/\1/')
  age=$(( (NOW - $(date -u -d "$d" +%s)) / 86400 ))
  dow=$(date -u -d "$d" +%u); dom=$(date -u -d "$d" +%d)
  if [ "$age" -le 14 ]; then continue; fi
  if [ "$dow" = 7 ] && [ "$age" -le 56 ]; then continue; fi
  if [ "$dom" = 01 ] && [ "$age" -le 366 ]; then continue; fi
  rm -f "$f"
done

date -u +%FT%TZ > "$DEST/last-success"
log "backup ok: $(basename "$DUMP") $(du -h "$DUMP" | cut -f1), $TABLES tables, uploads $(du -sh "$DEST/uploads" | cut -f1) in $(find "$DEST/uploads" -type f | wc -l) files, $(ls "$DEST"/db/*.dump | wc -l) dumps kept"
