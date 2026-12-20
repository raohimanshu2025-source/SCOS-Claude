#!/usr/bin/env bash
# One-command public demo on a fresh Ubuntu 22.04/24.04 cloud machine (1 GB RAM is enough; x86 or Arm, e.g. Oracle Cloud free tier).
# Run:  curl -fsSL https://raw.githubusercontent.com/raohimanshu2025-source/SCOS-Claude/main/cityos-dx/deploy/setup-public-demo.sh | sudo bash
# Optional: DX_DOMAIN=demo.example.in (your own domain pointing at this machine). Without it, <ip>.sslip.io is used.
# Optional: DX_CITY_PROFILE=demo for the made-up Demo City instead of the Kanpur departments (synthetic data either way).
# Optional: DX_MONITOR=1 also starts the Uptime Kuma monitor (see docs/MONITORING.md).
# Optional: DX_TLS chooses the web certificate (see docs/HANDOVER_FOR_CITY_IT.md):
#   letsencrypt (default)  free certificate from Let's Encrypt; needs ports 80 and 443 open to the internet
#   own                    the city's own certificate: also set DX_DOMAIN, DX_TLS_CERT_FILE and DX_TLS_KEY_FILE
#   internal               no outside certificate, for a trial inside an office or data-centre network; browsers warn
# Demo data only. This is not a live, certified or approved city system.
set -euo pipefail
[ "$(id -u)" -eq 0 ] || { echo "Please run as root: put sudo in front, e.g.  curl -fsSL <link> | sudo bash"; exit 1; }
REPO=${REPO:-https://github.com/raohimanshu2025-source/SCOS-Claude.git}
BRANCH=${BRANCH:-main}
DIR=/opt/cityos-dx
DX_TLS=${DX_TLS:-letsencrypt}
case "$DX_TLS" in letsencrypt|own|internal) ;; *) echo "DX_TLS must be letsencrypt, own or internal"; exit 1 ;; esac
if [ "$DX_TLS" = internal ]; then
  IP=$(hostname -I | awk '{print $1}')  # the address on the office or data-centre network
  DX_DOMAIN=${DX_DOMAIN:-$IP}
else
  IP=$(curl -fsS --max-time 15 https://api.ipify.org)
  DX_DOMAIN=${DX_DOMAIN:-${IP//./-}.sslip.io}
fi
if [ "$DX_TLS" = own ]; then
  [ -n "${DX_TLS_CERT_FILE:-}" ] && [ -f "$DX_TLS_CERT_FILE" ] && [ -n "${DX_TLS_KEY_FILE:-}" ] && [ -f "$DX_TLS_KEY_FILE" ] \
    || { echo "With DX_TLS=own, set DX_TLS_CERT_FILE (full chain, PEM) and DX_TLS_KEY_FILE (private key, PEM) to files on this machine, and DX_DOMAIN to the name in the certificate."; exit 1; }
fi
echo "== Setting up the City OS demo at https://$DX_DOMAIN"

# Small machines (1 GB, such as Azure B1s): add swap so the Docker build and the server have room.
if [ "$(awk '/MemTotal/ {print $2}' /proc/meminfo)" -lt 2000000 ] && ! swapon --show | grep -q .; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile && echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi
# Oracle Cloud Ubuntu images block every port except 22 inside the machine as well: open 80 (certificate check),
# 443 (the site), 8883 (MQTT) and 5671 (AMQP) and keep the rules after a restart. The cloud's own security list must allow them too.
if iptables -S INPUT 2>/dev/null | grep -q -- '-j REJECT'; then
  for p in 80 443 8883 5671; do
    iptables -C INPUT -p tcp -m state --state NEW --dport $p -j ACCEPT 2>/dev/null && continue
    n=$(iptables -L INPUT --line-numbers -n | awk '/REJECT/ {print $1; exit}')  # just before the reject-all rule
    iptables -I INPUT "${n:-1}" -p tcp -m state --state NEW --dport $p -j ACCEPT
  done
  command -v netfilter-persistent >/dev/null && netfilter-persistent save >/dev/null 2>&1 || true
fi
apt-get update -qq
apt-get install -y -qq docker.io docker-compose-v2 certbot git openssl >/dev/null
systemctl enable --now docker >/dev/null

mkdir -p "$DIR/tls"
if [ -d "$DIR/src/.git" ]; then git -C "$DIR/src" pull -q; else git clone -q --depth 1 -b "$BRANCH" "$REPO" "$DIR/src"; fi

# Web certificate. Whatever the choice, the files go where the container (user 1000) can read them.
rm -f "$DIR/tls/fullchain.pem" "$DIR/tls/privkey.pem"
if [ "$DX_TLS" = letsencrypt ]; then
  # Free certificate from Let's Encrypt, renewed automatically; the hook copies each new one into place.
  cat > /etc/letsencrypt-copy.sh <<HOOK
#!/bin/sh
cp -L /etc/letsencrypt/live/$DX_DOMAIN/fullchain.pem /etc/letsencrypt/live/$DX_DOMAIN/privkey.pem $DIR/tls/
chown 1000:1000 $DIR/tls/*.pem; chmod 600 $DIR/tls/privkey.pem
HOOK
  chmod +x /etc/letsencrypt-copy.sh
  certbot certonly --standalone --non-interactive --agree-tos --register-unsafely-without-email -d "$DX_DOMAIN" --deploy-hook /etc/letsencrypt-copy.sh \
    || { echo "Could not get the web certificate. Check that ports 80 and 443 are open to the internet (on Oracle Cloud: Networking > Virtual cloud networks > your network > Security lists > add ingress rules for TCP 80, 443, 8883 and 5671 from 0.0.0.0/0; on Azure: VM > Networking > inbound port rules), then run this again."; exit 1; }
  /etc/letsencrypt-copy.sh
elif [ "$DX_TLS" = own ]; then
  cp -L "$DX_TLS_CERT_FILE" "$DIR/tls/fullchain.pem"; cp -L "$DX_TLS_KEY_FILE" "$DIR/tls/privkey.pem"
  chown 1000:1000 "$DIR"/tls/*.pem; chmod 600 "$DIR/tls/privkey.pem"
  echo "Using the city's own certificate. When it is renewed, run this setup command again with the new files."
else
  echo "No outside certificate: the server uses the certificate from its own demo certificate authority. Browsers will warn"
  echo "until they trust that authority (root certificate: inside the data volume at pki/root/root.crt). Use this only for a trial."
fi

# Demo logins: one shared password for the demo accounts, a separate one for the administrator.
if [ ! -f "$DIR/logins.txt" ]; then
  GUEST="Demo-$(openssl rand -hex 4)-2026"; ADMIN="Admin-$(openssl rand -hex 8)-9"
  printf 'DX_DOMAIN=%s\nDX_CITY_PROFILE=%s\nDX_SEED_PASSWORD=%s\nDX_SEED_ADMIN_PASSWORD=%s\n' "$DX_DOMAIN" "${DX_CITY_PROFILE:-kanpur}" "$GUEST" "$ADMIN" > "$DIR/.env"; chmod 600 "$DIR/.env"
  if [ "${DX_CITY_PROFILE:-kanpur}" = kanpur ]; then
    ACCOUNTS="officer.<dept> and staff.<dept> for knn, kjs, kesco, traffic, fire, cmo, kda, pwd, uppcb, kctsl, iccc; also control, analyst, developer, auditor"
  else
    ACCOUNTS="officer.transport, officer.wd, officer.pcc, officer.cs, officer.mc, control, planner, analyst, developer, auditor"
  fi
  printf 'Demo site: https://%s\nDemo accounts (for your own live demo): %s\nDemo password: %s\nAdministrator (keep private): admin / %s\nFor each official, make a personal read-only login: log in as admin, open "Certificates and trust", then "Visitor logins for officials". Remove it after the visit.\n' "$DX_DOMAIN" "$ACCOUNTS" "$GUEST" "$ADMIN" > "$DIR/logins.txt"; chmod 600 "$DIR/logins.txt"
fi

# Keep the certificate choice in .env, so later docker compose commands (such as the reset below) start the same way.
setenv() { sed -i "/^$1=/d" "$DIR/.env"; printf '%s=%s\n' "$1" "$2" >> "$DIR/.env"; }
setenv DX_DOMAIN "$DX_DOMAIN"
if [ "$DX_TLS" = internal ]; then setenv DX_PUBLIC_TLS_CERT ""; setenv DX_PUBLIC_TLS_KEY ""; else setenv DX_PUBLIC_TLS_CERT /tls/fullchain.pem; setenv DX_PUBLIC_TLS_KEY /tls/privkey.pem; fi

cd "$DIR/src/cityos-dx"
# "< /dev/null": this script is read from a pipe (curl ... | bash), and docker compose would otherwise read, and
# swallow, the rest of the script from that pipe, so the steps below would silently never run.
docker compose --env-file "$DIR/.env" -f deploy/docker-compose.yml -f deploy/docker-compose.public.yml up -d --build < /dev/null
# Street map for the city map page: cut the Kanpur area out of the OpenStreetMap daily build (Protomaps) once and
# keep it in the data volume (about 1,000 tiles, 10 to 40 MB). Without it the site keeps the simpler cached map.
# To refresh the streets later, run the same command with "rm -f" of the file first.
if [ "${DX_CITY_PROFILE:-kanpur}" = kanpur ]; then
  sleep 5
  docker compose --env-file "$DIR/.env" -f deploy/docker-compose.yml -f deploy/docker-compose.public.yml exec -T dx \
    sh -c '[ -f "$DX_DATA_DIR/map/city.pmtiles" ] || node --no-warnings scripts/get-street-map.js' < /dev/null \
    || echo "The street map could not be downloaded now; the site keeps the simpler map. Run this setup command again later."
fi
# Optional uptime monitor (Uptime Kuma), only reachable from this machine: run the setup with DX_MONITOR=1.
if [ "${DX_MONITOR:-}" = 1 ]; then
  docker compose -p cityos-monitor -f deploy/docker-compose.monitor.yml up -d < /dev/null
  echo "Uptime monitor started on this machine (port 3001, not open to the internet). Open it as docs/MONITORING.md says."
fi
echo; cat "$DIR/logins.txt"
echo "Site address now: https://$DX_DOMAIN"
echo "Software version: $(git -C "$DIR/src" rev-parse --short HEAD) (commit on $BRANCH of $REPO). Note it down: it says exactly which code you are checking."
echo; echo "Reset the demo to its starting state:  cd $DIR/src/cityos-dx && docker compose --env-file $DIR/.env -f deploy/docker-compose.yml -f deploy/docker-compose.public.yml down -v && docker compose --env-file $DIR/.env -f deploy/docker-compose.yml -f deploy/docker-compose.public.yml up -d"
