# Deployment Rollback Procedure

1. **Stop incoming traffic / revert image tag** to the previous known-good release in `docker-compose.production.yml`.
2. **Never run destructive down-migrations** against live financial/audit tables without first taking an encrypted backup (`infrastructure/scripts/backup-postgres.mjs`).
3. **Restart previous release containers**:
   ```bash
   docker compose -f docker-compose.yml -f docker-compose.production.yml up -d --no-build
   ```
4. **Verify readiness**: Confirm `GET /api/v2/health/ready` returns `200` and review `docker compose logs api`.
5. **If database rollback is required**, restore the pre-deployment encrypted backup into a fresh database using `infrastructure/scripts/restore-postgres.mjs`, verify row integrity, and switch `DATABASE_URL`.
