#!/usr/bin/env python3
"""
Points everestacademycentre.com at the new site (the Node app on 127.0.0.1:3200) and turns the
staging address into a redirect. Run on the VPS as root:

    python3 switch-domain.py            make the change (keeps rollback copies)
    python3 switch-domain.py --rollback put WordPress back on the main domain

WordPress itself is not touched: its files, database and internal 8080 server block stay as they
are, so rolling back is only a matter of restoring the two config files and reloading nginx.
"""
import os, re, shutil, subprocess, sys

SITES = "/etc/nginx/sites-enabled"
MAIN = f"{SITES}/everestacademycentre.com.conf"
STAGING = f"{SITES}/everest.148-230-109-43.sslip.io.conf"
KEEP = "/root/everest-migration/nginx-before-launch"


def nginx_reload():
    subprocess.run(["nginx", "-t"], check=True)
    subprocess.run(["systemctl", "reload", "nginx"], check=True)


if "--rollback" in sys.argv:
    for f in (MAIN, STAGING):
        shutil.copy2(f"{KEEP}/{os.path.basename(f)}", f)
    nginx_reload()
    print("rolled back: WordPress is on the main domain again")
    sys.exit(0)

os.makedirs(KEEP, exist_ok=True)
for f in (MAIN, STAGING):
    keep = f"{KEEP}/{os.path.basename(f)}"
    if not os.path.exists(keep):  # never overwrite the original copies
        shutil.copy2(f, keep)

original = open(f"{KEEP}/everestacademycentre.com.conf").read()
blocks = [b for b in re.split(r"(?m)^(?=server \{)", original) if b.strip()]
www = next(b for b in blocks if "server_name www.everestacademycentre.com;" in b)
backend = next(b for b in blocks if "listen 8080;" in b)

main = """server {
  listen 80;
  listen [::]:80;
  listen 443 quic;
  listen 443 ssl;
  listen [::]:443 quic;
  listen [::]:443 ssl;
  http2 on;
  http3 off;
  ssl_certificate_key /etc/nginx/ssl-certificates/everestacademycentre.com.key;
  ssl_certificate /etc/nginx/ssl-certificates/everestacademycentre.com.crt;
  server_name everestacademycentre.com www1.everestacademycentre.com;
  # The folder is only used for certificate renewal files (/.well-known). Everything else
  # goes to the new site; the WordPress files in this folder are no longer served.
  root /home/everestacademycentrewp/htdocs/everestacademycentre.com;
  access_log /home/everestacademycentrewp/logs/nginx/access.log main;
  error_log /home/everestacademycentrewp/logs/nginx/error.log;
  client_max_body_size 20m;

  if ($scheme != "https") {
    rewrite ^ https://$host$request_uri permanent;
  }

  location ^~ /.well-known/ {
    auth_basic off;
    allow all;
  }

  # New site (Next.js, managed by PM2 as "everest-web").
  location / {
    proxy_pass http://127.0.0.1:3200;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Host $host;
    proxy_set_header X-Forwarded-Server $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "Upgrade";
    proxy_max_temp_file_size 0;
    proxy_connect_timeout 60;
    proxy_send_timeout 300;
    proxy_read_timeout 300;
    proxy_buffer_size 128k;
    proxy_buffers 4 256k;
    proxy_busy_buffers_size 256k;
  }
}
"""
open(MAIN, "w").write(www + main + backend)

staging = """# The staging address now only forwards to the real domain.
server {
  listen 80;
  listen [::]:80;
  listen 443 ssl;
  listen [::]:443 ssl;
  http2 on;
  ssl_certificate_key /etc/nginx/ssl-certificates/everest.148-230-109-43.sslip.io.key;
  ssl_certificate /etc/nginx/ssl-certificates/everest.148-230-109-43.sslip.io.crt;
  server_name everest.148-230-109-43.sslip.io;
  location ^~ /.well-known/ {
    root /home/everestweb/htdocs/everest.148-230-109-43.sslip.io;
    allow all;
  }
  location / {
    return 301 https://everestacademycentre.com$request_uri;
  }
}
"""
open(STAGING, "w").write(staging)

try:
    nginx_reload()
except subprocess.CalledProcessError:
    for f in (MAIN, STAGING):
        shutil.copy2(f"{KEEP}/{os.path.basename(f)}", f)
    subprocess.run(["systemctl", "reload", "nginx"])
    print("nginx rejected the new config; the original files were restored and nothing changed")
    sys.exit(1)
print("switched: everestacademycentre.com now serves the new site; staging redirects to it")
