# Secrets and environment settings

| Setting | Use |
| --- | --- |
| `DATABASE_URL` | Server-only PostgreSQL URL. Compose derives it from private service settings. |
| `DATABASE_POOL_MAX` | Per-process database pool limit, default 8. |
| `PUBLIC_ORIGIN` | Approved browser origin and host for public links and provider returns. Production requires a named HTTPS origin. |
| `API_PUBLIC_ORIGIN`, `CORS_ALLOWED_ORIGINS` | Optional canonical API origin and additional allowed browser origins. The API origin defaults to the public origin and CORS also allows the public origin. Production entries require named HTTPS. |
| `HOST`, `PORT`, `NODE_ENV` | API listener and runtime mode. Development defaults to loopback and port 3001. |
| `TRUST_PROXY_HOPS`, `TRUSTED_PROXY_IPS` | Production requires one hop and exact immediate proxy IP addresses. Keep internal ports private. |
| `AUTH_TOKEN_SECRET` | Required in production. Generate a 32-byte base64url key for scoped links and credential issuance. |
| `ENABLE_MERCHANT_PAYMENTS`, `PAYMENT_ENCRYPTION_KEY` | Merchant payments default to disabled in production. Enabling them requires a separate generated 32-byte base64url encryption key. |
| `COOKIE_SECURE`, `COOKIE_SAME_SITE` | Production requires secure cookies. SameSite defaults to `lax`. |
| `ENABLE_LEGACY_API_V1` | Temporary switch for the original backend v1 response contract. Defaults to false. |
| `CBMS_LIVE_OUTLET_SLUG`, `CBMS_SELLER_PAN`, `CBMS_USERNAME`, `CBMS_PASSWORD` | Optional live fiscal credentials for one configured outlet. Production and HTTPS are required. |
| `DEMO_PASSWORD` | Used only by the guarded development demo seed. |
| `CAFE_POS_API_TARGET` | Development-only Vite proxy target. |
| `VITE_CAFE_POS_API_ORIGIN` | Optional public Vite origin for a separately built browser frontend. |
| `CAFE_POS_API_ORIGIN`, `CAFE_POS_PUBLIC_ORIGIN` | Flutter build defines for the API URL and authorized origin. Use HTTPS outside debug. |

Generate each key independently in a controlled shell with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`. Store values securely and share the same keys across API replicas. Keep merchant and fiscal credentials server-side. The root and backend environment templates contain placeholders. Never commit populated files or inject secrets into Vite or Flutter builds.

Production startup diagnostics identify invalid setting names. Keep rotation plans for signing keys and encrypted merchant configuration. Replacing the signing key invalidates outstanding HMAC-verified checkout links and can affect deterministic reissuance. Existing stored credential digests remain verifiable. Replacing the encryption key requires an approved re-encryption procedure for existing merchant records. See the [merchant credential policy](../payments/credential-security.md) and [production security](production-security.md).
