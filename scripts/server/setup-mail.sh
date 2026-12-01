#!/usr/bin/env bash
# Run once on the VPS as root: lets the server send email for everestacademycentre.com.
#   - OpenDKIM signs outgoing mail for the domain (selector "everest1")
#   - Postfix introduces itself with the name that matches the server's reverse DNS, and sends over IPv4
# Safe to run again. The three DNS records it prints must exist at the domain's DNS host.
set -euo pipefail
DOMAIN=everestacademycentre.com
SELECTOR=everest1
HELO=$(dig +short -x "$(curl -4 -s ifconfig.me)" | sed 's/\.$//')
[ -n "$HELO" ] || { echo "No reverse DNS name found for this server."; exit 1; }

export DEBIAN_FRONTEND=noninteractive
dpkg -s opendkim >/dev/null 2>&1 || apt-get install -y -qq opendkim opendkim-tools >/dev/null

mkdir -p "/etc/opendkim/keys/$DOMAIN"
[ -f "/etc/opendkim/keys/$DOMAIN/$SELECTOR.private" ] || opendkim-genkey -b 2048 -d "$DOMAIN" -s "$SELECTOR" -D "/etc/opendkim/keys/$DOMAIN"
chown -R opendkim:opendkim /etc/opendkim
chmod 600 "/etc/opendkim/keys/$DOMAIN/$SELECTOR.private"

cat > /etc/opendkim.conf <<EOF
# Managed by scripts/server/setup-mail.sh
Syslog                  yes
UMask                   002
Mode                    s
Canonicalization        relaxed/simple
SubDomains              no
OversignHeaders         From
Socket                  inet:8891@localhost
PidFile                 /run/opendkim/opendkim.pid
UserID                  opendkim
KeyTable                /etc/opendkim/key.table
SigningTable            refile:/etc/opendkim/signing.table
InternalHosts           /etc/opendkim/trusted.hosts
ExternalIgnoreList      /etc/opendkim/trusted.hosts
EOF
echo "$SELECTOR._domainkey.$DOMAIN $DOMAIN:$SELECTOR:/etc/opendkim/keys/$DOMAIN/$SELECTOR.private" > /etc/opendkim/key.table
echo "*@$DOMAIN $SELECTOR._domainkey.$DOMAIN" > /etc/opendkim/signing.table
printf '127.0.0.1\n::1\nlocalhost\n' > /etc/opendkim/trusted.hosts
systemctl enable -q opendkim
systemctl restart opendkim

[ -f /etc/postfix/main.cf.before-everest-mail ] || cp /etc/postfix/main.cf /etc/postfix/main.cf.before-everest-mail
postconf -e "smtp_helo_name = $HELO" "smtp_address_preference = ipv4" "milter_default_action = accept" "milter_protocol = 6" "smtpd_milters = inet:localhost:8891" "non_smtpd_milters = inet:localhost:8891"
systemctl reload postfix

IP=$(curl -4 -s ifconfig.me)
KEY=$(grep -o '"[^"]*"' "/etc/opendkim/keys/$DOMAIN/$SELECTOR.txt" | tr -d '"\n')
echo "HELO name: $HELO"
echo "--- DNS records to add (type TXT) ---"
echo "NAME: @                       VALUE: v=spf1 ip4:$IP ~all"
echo "NAME: $SELECTOR._domainkey    VALUE: $KEY"
echo "NAME: _dmarc                  VALUE: v=DMARC1; p=none"
