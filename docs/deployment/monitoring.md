# Monitoring & Health Checks

## 1. Health & Readiness Endpoints
- **Liveness:** `GET /api/v2/health/live` -> `{ data: { status: "ok", checkedAt } }`
- **Readiness:** `GET /api/v2/health/ready` -> verifies PostgreSQL `SELECT 1`; returns `503 DATABASE_UNAVAILABLE` if DB is unreachable.

## 2. Structured Logging
- Emits structured JSON logs via `backend/src/infrastructure/logger/logger.ts` with `requestId` correlation (`req-*`).
- Sensitive fields (passwords, tokens, gateway secrets, recipient emails in mail logs) are redacted or SHA-256 hashed.
- Rate-limit store failures log `rate_limit.redis_unavailable` with `prefix` and `failClosed` mode.
- Mail delivery retries log `mail.delivery_attempt_failed` with `template`, `idempotencyKey`, and `attempt`.
