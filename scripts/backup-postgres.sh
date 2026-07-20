#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/pawns-orchestrator}"
BACKUP_DIR="${BACKUP_DIR:-/opt/pawns-orchestrator/backups/postgres}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

mkdir -p "$BACKUP_DIR"
cd "$APP_DIR"

if [ -f ".env" ]; then
  set -a
  # shellcheck disable=SC1091
  . ./.env
  set +a
fi

timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
outfile="$BACKUP_DIR/pawns_orchestrator_${timestamp}.sql.gz"

docker exec pawns-postgres pg_dump -U "${POSTGRES_USER:-pawns}" "${POSTGRES_DB:-pawns_orchestrator}" | gzip > "$outfile"
if [ ! -s "$outfile" ]; then
  rm -f "$outfile"
  echo "Backup failed or produced an empty file" >&2
  exit 1
fi
find "$BACKUP_DIR" -type f -name '*.sql.gz' -mtime +"$RETENTION_DAYS" -delete

echo "$outfile"
