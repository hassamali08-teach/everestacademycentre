#!/usr/bin/env bash
# Deploys the current working tree to the staging site on the VPS.
set -euo pipefail
HOST=averroes-vps
SITE_USER=everestweb
APP=/home/$SITE_USER/htdocs/everest.148-230-109-43.sslip.io
REL=$(date +%Y%m%d-%H%M%S)
tar --exclude=node_modules --exclude=.next --exclude=.git --exclude=.claude -czf - . \
  | ssh $HOST "mkdir -p $APP/releases/$REL && tar -xzf - -C $APP/releases/$REL && chown -R $SITE_USER:$SITE_USER $APP/releases"
ssh $HOST "cd /tmp && sudo -u $SITE_USER -H bash $APP/releases/$REL/scripts/remote-release.sh $APP $REL"
