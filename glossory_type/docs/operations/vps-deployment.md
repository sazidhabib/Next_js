# Single-VPS Deployment & Operations Runbook

This guide covers deploying **Glossory Commerce** on a single Linux VPS with Docker Compose, Caddy (automatic HTTPS), PostgreSQL 16, scheduled reservation cleanup, and daily off-VPS backups.

---

## 1. Initial Server Setup

```bash
cp .env.example .env
# Edit .env with strong passwords, real domain (SITE_DOMAIN, APP_URL),
# Cloudflare R2 / MinIO credentials, SSLCommerz credentials, and a random CRON_SECRET.
```

Start PostgreSQL first, apply Drizzle migrations, and run the idempotent seed script:

```bash
docker compose up -d db
npm ci
npm run db:migrate
npm run db:seed
```

Build and launch the full stack (`web` + `db` + `caddy`, plus `--profile local-media` if hosting MinIO on the same VPS instead of Cloudflare R2):

```bash
docker compose up -d --build
```

Verify health:

```bash
curl -fsS https://your-domain.com/api/health
```

---

## 2. Host Cron Jobs

Add the following entries via `crontab -e` on the VPS host:

```cron
# Release expired 15-minute online payment stock reservations every 5 minutes
*/5 * * * * curl -fsS -X POST -H "Authorization: Bearer YOUR_CRON_SECRET" https://your-domain.com/api/internal/cron/release-reservations >/dev/null

# Daily compressed PostgreSQL backup at 02:15 UTC (with optional S3/R2 sync)
15 2 * * * cd /opt/glossory_type && /usr/bin/env bash ./scripts/backup-db.sh >> /var/log/glossory-backup.log 2>&1
```

---

## 3. Verifying Backups & Restoring

Test a restore on a staging database or local Docker instance before relying on backups:

```bash
chmod +x scripts/backup-db.sh scripts/restore-db.sh
./scripts/backup-db.sh
./scripts/restore-db.sh backups/glossory_YYYYMMDD_HHMMSS.sql.gz
```
