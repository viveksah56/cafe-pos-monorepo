# Production Environment Setup (`DEPLOY-001`)

1. **Copy the production template:**
   ```bash
   cp .env.production.example .env
   chmod 600 .env
   ```
2. **Generate distinct 32-byte base64url secrets (43 chars):**
   ```bash
   # AUTH_TOKEN_SECRET
   openssl rand -base64 32 | tr '+/' '-_' | tr -d '='
   # BACKUP_ENCRYPTION_KEY (distinct value)
   openssl rand -base64 32 | tr '+/' '-_' | tr -d '='
   # POSTGRES_PASSWORD
   openssl rand -base64 24
   ```
3. **Verify required keys** (see [environment-variables.md](environment-variables.md) and [production-environment.md](production-environment.md)):
   - `NODE_ENV=production`
   - `CAFE_POS_INGRESS_HOST=<your-domain>`
   - `CAFE_POS_TLS_DIR=/etc/letsencrypt/live/<your-domain>`
   - `PUBLIC_ORIGIN=https://<your-domain>`
   - `CORS_ALLOWED_ORIGINS=https://<your-domain>`
   - `TRUST_PROXY_HOPS=1` & `TRUSTED_PROXY_IPS=172.29.42.10`
   - `ENABLE_MERCHANT_PAYMENTS=false`, `QUALIFIED_LIVE_PAYMENT_PROVIDERS=`, `SUBSCRIPTION_ENFORCEMENT=off`
