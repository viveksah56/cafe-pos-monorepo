# Production Environment Variables

Validated at startup by `backend/src/config/environment.schema.ts`.

| Variable | Default | Production Requirement |
| --- | --- | --- |
| `NODE_ENV` | `development` | `production` |
| `DATABASE_URL` | — | Required PostgreSQL URI (`DATABASE_POOL_MAX` `1..100`, default `8`) |
| `PUBLIC_ORIGIN` | — | Named `https://` origin (no IP, path, `.local`, `.internal`) |
| `CORS_ALLOWED_ORIGINS` | `""` | Comma-separated `https://` origins |
| `TRUST_PROXY_HOPS` | `0` | `1` in production |
| `TRUSTED_PROXY_IPS` | `""` | Exact edge proxy IP (`172.29.42.10`) |
| `COOKIE_SECURE` | `true` in prod | Must be `true` in production |
| `AUTH_TOKEN_SECRET` | — | Generated 32-byte base64url key (43 chars) used for token issuance and to derive the TOTP encryption key |
| `PAYMENT_ENCRYPTION_KEY` | — | Distinct 32-byte base64url key for merchant credentials and legacy TOTP enrollments |
| `ENABLE_MERCHANT_PAYMENTS` | `false` in prod | Keep `false` until `PAY-002` merchant qualification |
| `QUALIFIED_LIVE_PAYMENT_PROVIDERS` | `""` | Only `esewa` and/or `khalti` once individually qualified |
| `RATE_LIMIT_STORE` | `memory` | `redis` for multi-replica deployments |
| `RATE_LIMIT_FAIL_CLOSED` | `false` | `true` to deny requests if Redis is unreachable; `false` falls back to `BoundedStore` |
| `REDIS_URL` | — | Required `redis://` or `rediss://` URL when `RATE_LIMIT_STORE=redis` |
| `MAIL_PROVIDER` | `disabled` | `disabled`, `smtp`, `mailtrap`, or `google` |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_SECURE`, `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM` | — | Required when `MAIL_PROVIDER != disabled` |
| `BACKUP_DIR`, `BACKUP_ENCRYPTION_KEY`, `BACKUP_RETENTION_DAYS` | `./backups`, `—`, `30` | Optional 32-byte base64url key for AES-256-GCM encrypted backups |
| `SUBSCRIPTION_ENFORCEMENT` | `off` | Keep `off` until `SAAS-001`/`SAAS-002` commercial approval |

Preserve the existing payment encryption key for legacy TOTP enrollments until staff have successfully verified with their authenticator under the updated API. Successful authenticator verification re-encrypts the enrollment with the key derived from `AUTH_TOKEN_SECRET`. Include that key in the recovery plan for encrypted TOTP data.
