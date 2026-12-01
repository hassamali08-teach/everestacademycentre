#!/usr/bin/env bash
# Runs on the VPS as the site user: builds a release and switches the running app to it.
set -euo pipefail
APP=$1; REL=$2
export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh"
cd "$APP/releases/$REL"
ln -sfn "$APP/shared/.env" .env
npm ci --no-audit --no-fund >/dev/null
npx prisma generate >/dev/null
npx prisma migrate deploy | tail -2
# Content that must exist before the pages are built (safe to repeat).
node --env-file=.env --import tsx scripts/seed-blog.mts | tail -1
npm run build | tail -4
command -v pm2 >/dev/null || npm i -g pm2 >/dev/null
ln -sfn "$APP/releases/$REL" "$APP/current"
pm2 delete everest-web >/dev/null 2>&1 || true
pm2 start npm --name everest-web --cwd "$APP/current" -- run start -- -p 3200 -H 127.0.0.1 >/dev/null
pm2 save >/dev/null
(crontab -l 2>/dev/null | grep -v "pm2 resurrect" || true; echo "@reboot . \$HOME/.nvm/nvm.sh && pm2 resurrect >/dev/null 2>&1") | crontab -
ls -1dt "$APP"/releases/* | tail -n +4 | xargs -r rm -rf
pm2 jlist | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{for(const p of JSON.parse(s))console.log(p.name,p.pm2_env.status)})'
