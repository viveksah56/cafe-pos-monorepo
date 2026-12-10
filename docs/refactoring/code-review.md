# Repository review

| Area | Review and disposition |
| --- | --- |
| Runtime imports | Checked TypeScript and Dart source imports for missing local files and runtime cycles, excluding TypeScript type-only edges and treating Dart parts as library fragments. No unresolved local imports or runtime cycles were found. |
| Authentication and access | Reviewed cookie/session handling, origin and CSRF checks, staff role resolution, guest/device capabilities, scoped requests and platform-only operations. The negative suites use PostgreSQL fixtures. |
| Financial consistency | Reviewed drawer and bill versions, pending tender reservations, receipt issuance, refund bounds, idempotency and settlement claims. Settlement now verifies the outlet on both the transaction and its parent order, including during the claim. A malformed historical tender is hidden from unmatched results and rejected by reconciliation. |
| Payment security | Reviewed outlet-specific profile resolution, authenticated encryption, checkout claims, provider timeout paths and matching reference and amount before confirmation. Test providers are simulated. |
| Database | Generated and validated Prisma, applied all 16 migrations to disposable databases, and compared the existing local schema to the Prisma model. No drift was reported and this review adds no migration. |
| Scalability | Reviewed pagination, in-process rate limiting, database pool sizing and report queries. Platform overview returns the full tenant directory, and some large operational reads use fixed caps. Shared rate limiting, capacity tests and suitable pagination or read models remain deployment work. |
| API and deployment | Reconciled the OpenAPI operation list with Express, added the eight previously missing operations, removed 100 unmounted proposals, and exposed the legacy API switch in Compose. CI now runs the frontend tests and Prisma validation. |
| Cleanup | Inspected the interactive cleanup candidates and exited without deleting files. This worktree contains untracked application code and documentation. |

See [validation](validation-results.md), [operating limits](known-limitations.md), and [current API routes](../api/routes.md).
