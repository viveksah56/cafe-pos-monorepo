# API contract tests

Run from `backend` with an available local PostgreSQL instance and generated Prisma client.

```sh
npm run db:generate
CONTRACT_REPORT_PATH=/tmp/cafe-pos-contract-coverage.json node --env-file=.env scripts/test-postgres.mjs test:contract
```

The suite sends real requests to Express and validates the OpenAPI 3.1 JSON Schema with Ajv 2020 and format validators. It checks route matching, request parameters, JSON body types, response status, content type, endpoint schemas and envelope metadata. Invalid requests have an explicitly expected HTTP error. Body validation avoids request parameter coercion. Lower-level response fixtures check both returned request ID headers.

The coverage JSON records observed statuses per documented operation, untested operations and the two comparisons between documented and mounted routes. Matching uses the v2 route registry. A mismatch in either route inventory fails the contract run. A documented operation counts as exercised after at least one response passes validation. See [WEB-001 results](../audit/implementation/web-001.md).

Bodyless responses are checked for empty content. Download checks verify declared content type and a nonempty payload. The linked checkout is validated as API data. The test sends no payment credentials to external systems and completes no browser provider redirects. Legacy v1 is outside this contract run.
