# Backend setup

Create the `cafepos` PostgreSQL role and local `cafe_pos_db` using the [backend README](../../backend/README.md). Populate `backend/.env` using the [configuration reference](../security/secrets-management.md). In `backend/`, install dependencies, generate Prisma, apply migrations and run `npm run dev`. Use `npm run build` and `npm start` for the compiled server.

`GET /api/v2/health/live` checks HTTP and `GET /api/v2/health/ready` checks PostgreSQL. Run [backend verification](../testing/backend-testing.md) before deploying.
