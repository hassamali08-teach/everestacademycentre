# Server scripts

These run on the VPS as root. Copies live in `/opt/everest-db/`.

## Backups

`everest-backup.sh` runs every night at 03:15 server time from `/etc/cron.d/everest-backup` and writes to `/var/backups/everest/` (root only):

- `db/everest-YYYYMMDD-HHMM.dump`: database dump. Dailies are kept 14 days, Sunday dumps 8 weeks, first-of-month dumps 12 months.
- `uploads/`: a copy of every uploaded file. Files are never removed from this copy.
- `last-success`: when the last complete run finished.

Log: `/var/log/everest-backup.log`. A failed run writes a line starting `BACKUP FAILED`.

Run a backup now:

    sudo /opt/everest-db/backup.sh

Check that the newest backup really restores (uses a scratch database, only reads the live one):

    sudo /opt/everest-db/restore-test.sh

## Restoring for real

This replaces the live data with the contents of a dump. Take a fresh backup first.

    # 1. stop the site so nothing writes during the restore
    sudo -u everestweb -H bash -lc 'source ~/.nvm/nvm.sh && pm2 stop everest-web'
    # 2. restore the chosen dump over the live database
    docker exec -i everest-postgres pg_restore -U everest -d everest --clean --if-exists --no-owner --exit-on-error < /var/backups/everest/db/everest-YYYYMMDD-HHMM.dump
    # 3. bring back uploaded files if they were lost
    rsync -a /var/backups/everest/uploads/ /home/everestweb/htdocs/everest.148-230-109-43.sslip.io/shared/uploads/
    chown -R everestweb:everestweb /home/everestweb/htdocs/everest.148-230-109-43.sslip.io/shared/uploads
    # 4. start the site
    sudo -u everestweb -H bash -lc 'source ~/.nvm/nvm.sh && pm2 start everest-web'

## Limits

The backups are on the same disk as the live data. They protect against mistakes, bad deploys and
database corruption, but not against losing the server or its disk. Keep a second copy somewhere else.

## The live domain

Since 2026-12-01 `everestacademycentre.com` serves the new site (the Node app on port 3200).
`switch-domain.py` made that change by rewriting two nginx files; the originals are kept in
`/root/everest-migration/nginx-before-launch/`.

- WordPress was not deleted. Its files and database are still on the server but are no longer
  reachable from the internet. A final dump of its database is in `/root/everest-migration/`.
- The staging address `everest.148-230-109-43.sslip.io` now redirects to the real domain.
- To put WordPress back on the main domain: `sudo python3 /opt/everest-db/switch-domain.py --rollback`
- The files were edited directly, outside CloudPanel. Saving this site's vhost in the CloudPanel
  screen would overwrite them; if that happens, run `switch-domain.py` again.
