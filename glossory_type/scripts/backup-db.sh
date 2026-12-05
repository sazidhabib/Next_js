#!/usr/bin/env bash
set -euo pipefail

# Daily PostgreSQL backup script for single-VPS Docker deployments.
# Optionally syncs compressed dumps to off-VPS S3 / Cloudflare R2 via AWS CLI.

BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-14}"
POSTGRES_DB="${POSTGRES_DB:-glossory}"
POSTGRES_USER="${POSTGRES_USER:-glossory}"
TIMESTAMP="$(date -u +"%Y%m%d_%H%M%S")"
DUMP_FILE="${BACKUP_DIR}/glossory_${TIMESTAMP}.sql.gz"

mkdir -p "${BACKUP_DIR}"

if [ -n "${DATABASE_URL:-}" ] && command -v pg_dump >/dev/null 2>&1; then
  pg_dump "${DATABASE_URL}" --no-owner --no-acl | gzip -9 > "${DUMP_FILE}"
else
  docker compose exec -T db pg_dump -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" --no-owner --no-acl | gzip -9 > "${DUMP_FILE}"
fi

echo "Created backup: ${DUMP_FILE}"

# Prune older local archives
find "${BACKUP_DIR}" -type f -name "glossory_*.sql.gz" -mtime +"${RETENTION_DAYS}" -delete

# Optional off-VPS upload to S3 / Cloudflare R2
if [ -n "${BACKUP_S3_BUCKET:-}" ]; then
  if ! command -v aws >/dev/null 2>&1; then
    echo "ERROR: BACKUP_S3_BUCKET is set but 'aws' CLI is not installed." >&2
    exit 1
  fi
  S3_ARGS=()
  if [ -n "${BACKUP_S3_ENDPOINT:-}" ]; then
    S3_ARGS+=(--endpoint-url "${BACKUP_S3_ENDPOINT}")
  fi
  aws s3 cp "${DUMP_FILE}" "s3://${BACKUP_S3_BUCKET}/db-backups/$(basename "${DUMP_FILE}")" "${S3_ARGS[@]}"
  echo "Synced backup to s3://${BACKUP_S3_BUCKET}/db-backups/$(basename "${DUMP_FILE}")"
fi
