# Production Troubleshooting (`DEPLOY-001`)

| Symptom | Likely Cause | Diagnostic & Resolution |
| --- | --- | --- |
| `api` exits on startup (`Invalid server configuration`) | Missing/weak `AUTH_TOKEN_SECRET`, non-HTTPS `PUBLIC_ORIGIN`, or missing `TRUSTED_PROXY_IPS` | Check `docker compose logs api` for logged field names; validate `.env` against [environment-variables.md](environment-variables.md). |
| `GET /api/v2/health/ready` returns `503` | PostgreSQL unreachable or migrations incomplete | Check `docker compose ps db migrate` and `docker compose logs db`. |
| `421 Misdirected Request` from Nginx | `Host` header does not match `CAFE_POS_INGRESS_HOST` | Verify DNS and `CAFE_POS_INGRESS_HOST` in `.env`. |
| `403` on state-changing API requests | Missing/mismatched `Origin` or CSRF token | Confirm `PUBLIC_ORIGIN` and `CORS_ALLOWED_ORIGINS` match the browser URL exactly. |
| `rate_limit.redis_unavailable` in logs | Redis container down or `REDIS_URL` misconfigured | Check `docker compose ps redis`; `BoundedStore` keeps rate limiting active if `RATE_LIMIT_FAIL_CLOSED=false`. |
| `backup.failed` | Disk full, `pg_dump` auth failure, or invalid `BACKUP_ENCRYPTION_KEY` | Check disk space on `$BACKUP_DIR` and verify 43-char base64url key. |
