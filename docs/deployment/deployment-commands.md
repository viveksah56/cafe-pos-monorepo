# Production Deployment Commands (`DEPLOY-001`)

Run from `/opt/cafe-pos`:

```bash
# 1. Validate merged Compose configuration
docker compose -f docker-compose.yml -f docker-compose.production.yml config --quiet

# 2. Build production images (API + React/Nginx)
docker compose -f docker-compose.yml -f docker-compose.production.yml build

# 3. Start PostgreSQL & Redis first
docker compose -f docker-compose.yml -f docker-compose.production.yml up -d db redis

# 4. Run Prisma production migrations
docker compose -f docker-compose.yml -f docker-compose.production.yml run --rm migrate

# 5. Start API, background jobs, and Nginx TLS edge
docker compose -f docker-compose.yml -f docker-compose.production.yml up -d api jobs web

# 6. Verify health & inspect logs
docker compose -f docker-compose.yml -f docker-compose.production.yml ps
curl -fsS https://<your-domain>/api/v2/health/ready
docker compose -f docker-compose.yml -f docker-compose.production.yml logs --tail=100 api web

# 7. Graceful restart / version update
git pull --ff-only
docker compose -f docker-compose.yml -f docker-compose.production.yml up -d --build
```
See [rollback.md](rollback.md) for rollback steps.
