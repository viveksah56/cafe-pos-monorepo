# Backend verification

```sh
cd backend
npm ci
npm run db:generate
npm run check
npm run build
npm run test:unit
node --env-file=.env scripts/test-postgres.mjs
```

The integration runner validates that `DATABASE_URL` points to local PostgreSQL. It creates a new database for each authentication, tenancy, counter, and audit suite, applies migrations, runs the test, and drops that database. The database role needs permission to create test databases, or configure `TEST_PGADMIN_HOST` and the `PGUSER`/socket authentication for a local database administrator. The runner never resets the configured development database.

Tested behaviors include authorization, guest and device access, billing and split tenders, encrypted merchant configuration, provider amount checks, concurrent checkout, fiscal PDF responses and audit immutability.
