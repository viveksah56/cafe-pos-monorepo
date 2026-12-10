# Production Setup Guide (PROD-001)

## 1. Prerequisites
- Docker Engine + Docker Compose v2
- Valid TLS certificate pair (`fullchain.pem`, `privkey.pem`) in `$CAFE_POS_TLS_DIR`
- DNS record pointing `$CAFE_POS_INGRESS_HOST` to the edge host

## 2. Reproducible Deployment Commands
```bash
# 1. Configure .env from .env.example and backend/.env.example (never commit secrets)
# 2. Validate merged Compose configuration
docker compose -f docker-compose.yml -f docker-compose.production.yml config --quiet

# 3. Build and start PostgreSQL, Redis, migrations, API, background jobs, and Nginx TLS edge
docker compose -f docker-compose.yml -f docker-compose.production.yml up -d --build
```

## 3. Services Included
- `db`: PostgreSQL 18 with healthcheck, `30s` stop grace period, and `1G` memory limit.
- `redis`: Redis 7 (`noeviction`, AOF persistence) for shared multi-replica rate limiting (`RATE_LIMIT_STORE=redis`).
- `migrate`: Runs `prisma migrate deploy` before `api` and `jobs` start.
- `api`: Node.js Express server with `/api/v2/health/ready` healthcheck and `512M` memory limit.
- `jobs`: Runs `dist/src/modules/subscriptions/jobs/run-subscription-lifecycle.js` every 300s.
- `web`: Nginx edge terminating TLS 1.2/1.3, HSTS, and request/rate limits.
