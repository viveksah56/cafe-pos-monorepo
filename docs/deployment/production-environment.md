# Production Environment Configuration (`LAUNCH-001`)

Reference template: [`.env.production.example`](../../.env.production.example).

1. **Startup Fail-Closed Validation:** `backend/src/config/environment.schema.ts` rejects startup in `NODE_ENV=production` if:
   - `PUBLIC_ORIGIN` or `CORS_ALLOWED_ORIGINS` is not a named `https://` origin.
   - `TRUST_PROXY_HOPS !== 1` or `TRUSTED_PROXY_IPS` is empty/wildcard (`0.0.0.0`, `::`).
   - `COOKIE_SECURE` is `false`.
   - `AUTH_TOKEN_SECRET` (or `BACKUP_ENCRYPTION_KEY` / `PAYMENT_ENCRYPTION_KEY` when set) is missing, <32 bytes, or contains placeholder text.
2. **Secret Generation Procedure:**
   ```bash
   openssl rand -base64 32 | tr '+/' '-_' | tr -d '='
   ```
   Generate separate values for `AUTH_TOKEN_SECRET` and `BACKUP_ENCRYPTION_KEY`.
3. **Deferred Feature Locks:** Keep `ENABLE_MERCHANT_PAYMENTS=false`, `QUALIFIED_LIVE_PAYMENT_PROVIDERS=""`, and `SUBSCRIPTION_ENFORCEMENT=off`. Live CBMS remains hardcoded `liveEnabled: false` in `backend/src/modules/billing/fiscal/controllers/fiscal.controller.ts`.
