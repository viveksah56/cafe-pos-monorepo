# PROD-001 — Production Preparation Without External Credentials

**Date:** 2026-12-06  
**Status:** `PARTIAL` *(Locally actionable infrastructure, rate-limiting, backup/restore, and scalable mail implemented and verified; live hosting/credentials remain external)*

## 1. Source-Code & Infrastructure Work Completed
- **Environment Validation:** Extended `backend/src/config/environment.schema.ts` and `backend/.env.example` with `RATE_LIMIT_STORE`, `RATE_LIMIT_FAIL_CLOSED`, `REDIS_URL`, `MAIL_PROVIDER` (`disabled|smtp|mailtrap|google`), `MAIL_*`, `BACKUP_DIR`, `BACKUP_ENCRYPTION_KEY`, and `BACKUP_RETENTION_DAYS`.
- **Production Docker Compose:** Updated `docker-compose.production.yml` with `redis` service (`redis:7-alpine`, healthcheck), `jobs` worker (`run-subscription-lifecycle.js`), `stop_grace_period`, and memory limits.
- **Shared Rate Limiting:** Added `RedisRateLimitStore` in `backend/src/middleware/rate-limit.middleware.ts` with configurable `failClosed` or safe fallback to `BoundedStore` (never silently disabling rate limits).
- **Encrypted Backup & Restore:** Added `infrastructure/scripts/backup-postgres.mjs` (AES-256-GCM encryption, `.sha256` manifest, retention pruning) and `infrastructure/scripts/restore-postgres.mjs` (checksum verification, production guard).
- **Scalable Mail Module:** Added `backend/src/modules/mail/` (Monolithic MVC) with `DisabledMailAdapter`, `SmtpMailAdapter`, 7 notification templates, idempotency protection, retry policy, and recipient hashing in logs, mounted at `/api/v2/platform/mail/*`.

## 2. Local Verification Evidence
- `cd backend && npm run check && npm run test:unit && npm run build`: **Passed** (`0` TS errors, **39/39** unit tests including `rate-limit-store.test.ts` and `mail.test.ts`).
- `TEST_PGADMIN_HOST=127.0.0.1 node scripts/test-postgres.mjs test:security test:auth`: **Passed**.
- Disposable PostgreSQL encrypted backup & restore drill (`backup-postgres.mjs` -> AES-256-GCM `.enc` + `.sha256` -> `restore-postgres.mjs`): **Passed**.

## 3. External Qualification Still Required
- Provisioned host, TLS certificates, off-host backup storage (`OPS-001`), live SMTP credentials (`AUTH-001`), live Khalti/eSewa merchant accounts (`PAY-002`), IRD CBMS authorization (`FIS-001`), and Flutter CI/device signing (`MOB-001`, `MOB-002`).
