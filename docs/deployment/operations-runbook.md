# Operations Runbook (`LAUNCH-001`)

## 1. Health & Readiness Monitoring
- **Liveness:** `GET /api/v2/health/live` (`200 OK`)
- **Readiness:** `GET /api/v2/health/ready` (`200 OK` when PostgreSQL responds to `SELECT 1`; `503 DATABASE_UNAVAILABLE` otherwise)
- **TLS Certificate Renewal:** Monitor `/etc/cafe-tls/fullchain.pem` expiration (`>= 14 days` lead time) and reload Nginx (`docker compose exec web nginx -s reload`).

## 2. Alert Thresholds & Incident Response
- **5xx Spike / Readiness Failure:** Inspect `docker compose logs --tail=200 api db` and correlate by `requestId` (`req-*`).
- **Redis Unavailable (`rate_limit.redis_unavailable`):** Verify `redis` container health; `BoundedStore` fallback keeps rate limiting active when `RATE_LIMIT_FAIL_CLOSED=false`.
- **Backup Failure (`backup.failed`):** Check disk utilization on `$BACKUP_DIR`, PostgreSQL connectivity, and `BACKUP_ENCRYPTION_KEY`.
- **Authentication / Brute-Force Spike:** Review `audit_logs` (`outcome = 'denied' | 'failed'`) via `/audit` or `/platform-admin/security`.

## 3. Manual Invitation & Password Reset (When `MAIL_PROVIDER=disabled`)
- Owners/admins issue single-use, time-limited invitation or password-reset links from `/staff` and share them securely out-of-band.
- Recovery tokens are never logged in application logs.
