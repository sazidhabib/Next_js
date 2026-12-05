#!/usr/bin/env bash
set -euo pipefail

# Restores a compressed .sql.gz dump into PostgreSQL.
# Usage: ./scripts/restore-db.sh backups/glossory_20261205_020000.sql.gz

if [ $# -lt 1 ]; then
  echo "Usage: $0 <path-to-backup.sql.gz>" >&2
  exit 1
fi

DUMP_FILE="$1"
if [ ! -f "${DUMP_FILE}" ]; then
  echo "Backup file not found: ${DUMP_FILE}" >&2
  exit 1
fi

POSTGRES_DB="${POSTGRES_DB:-glossory}"
POSTGRES_USER="${POSTGRES_USER:-glossory}"

read -r -p "Restore ${DUMP_FILE} into database '${POSTGRES_DB}'? Type 'RESTORE' to continue: " CONFIRM
if [ "${CONFIRM}" != "RESTORE" ]; then
  echo "Aborted."
  exit 1
fi

if [ -n "${DATABASE_URL:-}" ] && command -v psql >/dev/null 2>&1; then
  gunzip -c "${DUMP_FILE}" | psql "${DATABASE_URL}"
else
  gunzip -c "${DUMP_FILE}" | docker compose exec -T db psql -U "${POSTGRES_USER}" -d "${POSTGRES_DB}"
fi

echo "Database restore completed from ${DUMP_FILE}"
