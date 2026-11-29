#!/usr/bin/env sh
# Christmas Wonderland setup for macOS / Linux: checks Docker, writes .env, builds and starts everything.
# Safe to re-run (keeps your .env and family data).   Usage: ./setup.sh
set -eu
cd "$(dirname "$0")"

step() { printf '\n==> %s\n' "$1"; }
fail() { printf '\nERROR: %s\n' "$1" >&2; exit 1; }

step "Checking Docker"
command -v docker >/dev/null 2>&1 || fail "Install Docker Desktop (or Docker Engine) first: https://docs.docker.com/get-docker/"
docker info >/dev/null 2>&1 || fail "Docker is installed but not running. Start it and run setup again."
docker compose version >/dev/null 2>&1 || fail "Docker Compose v2 is required."

lan_ip() {
  ip=""
  if command -v ipconfig >/dev/null 2>&1; then ip=$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || true); fi
  if [ -z "$ip" ] && command -v ip >/dev/null 2>&1; then ip=$(ip route get 1.1.1.1 2>/dev/null | awk '{for(i=1;i<=NF;i++) if($i=="src") print $(i+1)}' | head -n1); fi
  if [ -z "$ip" ] && command -v hostname >/dev/null 2>&1; then ip=$(hostname -I 2>/dev/null | awk '{print $1}'); fi
  printf '%s' "$ip"
}
set_env() { # key value
  if grep -q "^$1=" .env; then
    tmp=$(mktemp); sed "s|^$1=.*|$1=$2|" .env > "$tmp" && mv "$tmp" .env
  else
    printf '%s=%s\n' "$1" "$2" >> .env
  fi
}
get_env() { grep "^$1=" .env | head -n1 | cut -d= -f2-; }

step "Preparing settings (.env)"
IP=$(lan_ip)
if [ ! -f .env ]; then
  cp .env.example .env
  set_env CW_ADMIN_PIN "$(LC_ALL=C tr -dc '0-9' </dev/urandom | head -c 6)"
  set_env CW_SECRET_KEY "$(LC_ALL=C tr -dc 'A-Za-z0-9' </dev/urandom | head -c 48)"
  set_env CW_LAN_IP "$IP"
  echo "    Created .env with a new Studio PIN and secret key."
else
  echo "    Keeping your existing .env."
  [ -n "$IP" ] && [ "$(get_env CW_LAN_IP)" != "$IP" ] && set_env CW_LAN_IP "$IP" && echo "    Updated CW_LAN_IP to $IP."
fi
HTTPS_PORT=$(get_env CW_HTTPS_PORT); HTTPS_PORT=${HTTPS_PORT:-443}
HTTP_PORT=$(get_env CW_HTTP_PORT); HTTP_PORT=${HTTP_PORT:-80}
SUFFIX=""; [ "$HTTPS_PORT" != "443" ] && SUFFIX=":$HTTPS_PORT"
HSUFFIX=""; [ "$HTTP_PORT" != "80" ] && HSUFFIX=":$HTTP_PORT"

step "Building and starting Christmas Wonderland (first run takes a few minutes)"
docker compose up -d --build

step "Waiting for the North Pole to wake up"
i=0
until curl -sk -o /dev/null -w '%{http_code}' --max-time 3 "https://localhost$SUFFIX/api/v1/health" | grep -q 200; do
  i=$((i+1)); [ "$i" -gt 60 ] && fail "The app did not become healthy. See: docker compose logs"
  sleep 3
done

step "Christmas Wonderland is running!"
echo "    On this computer:  https://localhost$SUFFIX"
[ -n "$IP" ] && echo "    On phones/tablets: https://$IP$SUFFIX"
[ -n "$IP" ] && echo "    Install the certificate on each device first: http://$IP$HSUFFIX/wonderland-root.crt"
echo "    Candy Cane Studio PIN: $(get_env CW_ADMIN_PIN)   (stored in .env)"
