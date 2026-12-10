# Cafe POS load testing

Install k6, start a local PostgreSQL server that permits test database creation,
and run the disposable test fixture:

```bash
cd backend
node --env-file=.env scripts/test-postgres.mjs test:load
```

The runner creates and migrates a disposable database, starts a loopback API
with synthetic accounts and simulated payment providers, runs both scenarios,
and removes the database. Set `K6_EXECUTABLE` to use a specific local k6 binary.
The default fixture API is on port 43891. To choose a different loopback port,
set `E2E_API_URL`.

The baseline scenario reads liveness and readiness. The authenticated
scenario checks that each owner can read their own bill list and dining floor,
and that direct access to the other tenant's outlet is denied. Latency
thresholds are provisional. The backend security and API contract suites
exercise rate-limit behavior separately.
