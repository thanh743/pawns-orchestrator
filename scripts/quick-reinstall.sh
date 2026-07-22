#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="${APP_DIR:-/opt/pawns-orchestrator}"
RESET_PAWNS="${RESET_PAWNS:-false}"

if [ "$(id -u)" -ne 0 ]; then
  echo "Please login VPS as root, then run this script again." >&2
  exit 1
fi

if [ "$RESET_PAWNS" != "true" ]; then
  cat >&2 <<EOF
This will remove the current Pawns dashboard, database volume, imported proxies and node mappings.

Run again with:
  RESET_PAWNS=true bash scripts/quick-reinstall.sh

Or remote one-line:
  curl -fsSL https://raw.githubusercontent.com/thanh743/pawns-orchestrator/main/scripts/quick-reinstall.sh -o /tmp/reinstall-pawns.sh
  RESET_PAWNS=true DASHBOARD_PASSWORD='routerProxy' bash /tmp/reinstall-pawns.sh
EOF
  exit 1
fi

if [ -d "$APP_DIR" ]; then
  cd "$APP_DIR"
  docker compose down -v --remove-orphans || true
fi

docker ps -a --format '{{.Names}}' | grep -E '^(pawns-|eo-pawns-|eo-sidecar-)' | xargs -r docker rm -f
docker volume ls --format '{{.Name}}' | grep -E 'pawns.*postgres|pawns-orchestrator_postgres-data' | xargs -r docker volume rm -f
rm -rf "$APP_DIR"

curl -fsSL https://raw.githubusercontent.com/thanh743/pawns-orchestrator/main/scripts/quick-install.sh -o /tmp/quick-install-pawns.sh
chmod +x /tmp/quick-install-pawns.sh
bash /tmp/quick-install-pawns.sh

