# Production Configuration Checklist (QA-003)

**Source:** `backend/src/config/environment.schema.ts`, `docker-compose.production.yml`, `infrastructure/nginx/cafe-pos.production.conf.template`

| Variable / Config | Required Production Value | Verified Behavior |
| --- | --- | --- |
| `NODE_ENV` | `production` | Activates strict HTTPS origin, proxy, cookie, and key checks. |
| `DATABASE_URL` | `postgresql://...` | Primary PostgreSQL connection; `DATABASE_POOL_MAX` bounded `1..100` (default `8`). |
| `PUBLIC_ORIGIN` | `https://<domain>` | Must be named HTTPS origin without path, IP, or `.local`/`.internal`. |
| `API_PUBLIC_ORIGIN` | `https://<api-domain>` (optional) | Same strict HTTPS rule when set. |
| `CORS_ALLOWED_ORIGINS` | Comma-separated HTTPS origins | Checked by `browserOrigins` middleware. |
| `TRUST_PROXY_HOPS` | `1` | Required when `TRUSTED_PROXY_IPS` is set (Nginx edge IP `172.29.42.10`). |
| `TRUSTED_PROXY_IPS` | Exact proxy IP(s) | Rejects `0.0.0.0` / `::`. |
| `COOKIE_SECURE` | `true` | Enforced in production; `SameSite=None` requires `COOKIE_SECURE=true`. |
| `AUTH_TOKEN_SECRET` | 32-byte base64url (43 chars) | Rejects placeholder strings and low-entropy values. |
| `PAYMENT_ENCRYPTION_KEY` | 32-byte base64url (43 chars) | Required if `ENABLE_MERCHANT_PAYMENTS=true` or key is set. |
| `ENABLE_MERCHANT_PAYMENTS` | `false` (until `PAY-002` cleared) | Fails closed when disabled. |
| `QUALIFIED_LIVE_PAYMENT_PROVIDERS` | `""` or `esewa,khalti` | Production only permits individually qualified providers. |
| `SUBSCRIPTION_ENFORCEMENT` | `off` or `managed` | Controlled rollout flag for `SAAS-002`. |
| `PLATFORM_SUBSCRIPTION_POLICY_REF` & `PLATFORM_SUBSCRIPTION_TAX_BPS` | Paired policy ref + bps (`0..10000`) | Must be configured together. |
| `CAFE_POS_INGRESS_HOST` & `CAFE_POS_TLS_DIR` | Hostname + dir with `fullchain.pem` / `privkey.pem` | Used by Nginx TLS termination & HSTS (`max-age=31536000`). |
