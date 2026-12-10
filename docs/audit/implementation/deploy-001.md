# DEPLOY-001 — Final Deployment Package

**Date:** 2026-12-06  
**Scope:** Reproducible deployment package for the **Web Cash POS** scope (`Khalti`, `eSewa`, `Fonepay`, `NEPALPAY`, live `CBMS`, paid `SaaS`, `Android`, and `iOS` deferred).

## 1. Deployment Package Contents
- **Compose & Containers:** `docker-compose.yml`, `docker-compose.production.yml`, `backend/Dockerfile`, `infrastructure/docker/web.Dockerfile`, `infrastructure/nginx/cafe-pos.production.conf.template`.
- **Environment Template:** `.env.production.example` (with cash-only feature locks `ENABLE_MERCHANT_PAYMENTS=false`, `QUALIFIED_LIVE_PAYMENT_PROVIDERS=""`, `SUBSCRIPTION_ENFORCEMENT=off`).
- **Backup & Restore:** `infrastructure/scripts/backup-postgres.mjs`, `infrastructure/scripts/restore-postgres.mjs`.
- **Operator Guides (`docs/deployment/`):** `server-setup.md`, `environment-setup.md`, `domain-and-https.md`, `database-setup.md`, `deployment-commands.md`, `backup-and-restore.md`, `rollback.md`, `monitoring.md`, `hosted-testing.md`, `restaurant-onboarding.md`, `troubleshooting.md`.

## 2. Local Configuration Validation
- `backend/src/config/environment.schema.ts` validated via `npm run check` and `npm run test:unit` (`39/39` passed).
- `docker` CLI is not installed on this local macOS workstation, so `docker compose config` and container image builds must be executed on the target Linux host or GitHub Actions (`checks.yml` `ingress-config` job).

## 3. Release Gate Status
All **20 hosted release checklist items** remain **Open** until executed on the provisioned staging/production host.
