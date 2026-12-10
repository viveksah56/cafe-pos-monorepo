# Production Database Setup (`DEPLOY-001`)

1. **PostgreSQL 18 (`db` service or external managed PostgreSQL):**
   - `docker-compose.yml` + `docker-compose.production.yml` run `postgres:18` with persistent volume `cafe-pos-data` (`/var/lib/postgresql`), `pg_isready` healthcheck, and `1G` memory limit.
   - For external managed PostgreSQL, point `DATABASE_URL` to the SSL-enabled connection string and tune `DATABASE_POOL_MAX` (`1..100`, default `8`).
2. **Migrations (non-destructive only):**
   - `migrate` service executes `prisma migrate deploy` across all **23** Prisma migrations before `api` and `jobs` start.
   - **Never** run `prisma migrate reset` or `prisma db push --force-reset` in staging/production.
   - **Never** seed demo businesses (`prisma db seed`) in production.
