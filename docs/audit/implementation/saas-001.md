# SAAS-001 subscription lifecycle and platform billing

**Status.** P0 · PARTIAL. The database, lifecycle, operator and owner workflows, and platform payment ledger passed local validation. Commercial policy approval and an approved platform checkout adapter remain external requirements.

## Implementation

| Area | Files |
| --- | --- |
| Data | `backend/prisma/models/subscriptions` and `backend/prisma/migrations/20261130000100_platform_subscriptions/migration.sql` add versioned plans, immutable rates, stored entitlements, current business subscriptions, events, platform invoices and payments. |
| Lifecycle | `backend/src/modules/subscriptions` implements optional trial onboarding, term dates, plan changes, grace, renewal, expiry, cancellation and commercial suspension. `backend/src/modules/tenants/tenant.service.ts` records an optional registration selection atomically. |
| Billing | `backend/src/modules/subscriptions/billing` implements approved-policy invoice preparation, separate checkout claims, durable provider reference and review handling, authoritative payment matching, and atomic invoice and term updates. Restaurant data and merchant credentials remain in the outlet payment domain. |
| API and scheduler | Subscription routes use the standardized response, ownership checks and idempotent commands. The compiled lifecycle command runs as a separate scheduler invocation. |
| Web | Published pricing, plan selection on registration, owner account and billing history, and platform plan, subscriber and revenue views use the existing Axios, TanStack Query and shadcn components. |
| Flutter | Account → Subscription provides owner-only plan status, dates and paginated invoice history. Commercial changes are managed on the web. |

No plan or platform payment provider is seeded. The migration creates empty commercial tables and leaves existing tenant access and financial records intact. SAAS-002 remains the separate entitlement enforcement phase.

## Verification

| Command or check | Actual result |
| --- | --- |
| Backend `npm run check`, `npm run build`, `prisma validate` | Passed. Prisma client generation succeeded. |
| Backend `npm run test:unit` | 16 tests passed. |
| `TEST_PGADMIN_HOST=/tmp node --env-file=.env scripts/test-postgres.mjs` | All six PostgreSQL suites passed using separate disposable databases. The existing PostgreSQL concurrent-query deprecation warning remains. |
| `prisma migrate deploy` and migration diff | All 18 migrations applied on a separate disposable database. Prisma reported no schema drift. |
| `npm run subscriptions:tick` | The compiled command completed against the migrated disposable database. The subscription suite exercised the job on due records, including simultaneous invocations. |
| React type check, tests and production build | Passed. Eight tests passed. |
| Flutter formatting, analysis, tests and bundle build | Passed. Twenty tests passed. The bundle used a fixture HTTPS origin. |
| OpenAPI and backlog JSON, local OpenAPI references, Compose YAML and `git diff --check` | Passed. OpenAPI documents 22 subscription operations. |

The subscription suite covers trial eligibility, version publishing under concurrency, historical prices and invoice immutability, scope checks, timeout and lost-response protection, mismatched payment evidence, payment declines, duplicate provider references, concurrent payment replays, prepaid monthly-to-yearly renewal, cancellation, grace and expiry. All provider evidence was generated in the fixture. No live transaction or production database was used. Browser-provider staging and signed native packages were outside local validation.

## Remaining release gates

Approve commercial and subscription tax and invoice policy, including legal receipt format and any immediate-cancellation or refund rules. Integrate a separately owned platform merchant under an approved contract and verify checkout, provider callbacks, status recovery and settlement in staging. Provide a production job schedule and monitoring. Subscription payments remain unavailable until a verified platform adapter is implemented. [Commercial policy](../../subscriptions/commercial-policy.md) · [Billing integration boundary](../../subscriptions/platform-billing.md)
