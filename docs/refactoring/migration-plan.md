# Modular monolith migration

This release moves existing code into domain folders, keeps public REST endpoints stable, and uses one PostgreSQL database. React and Flutter consume the same API for billing, checkout and fiscal documents.

| Phase | Delivered |
| --- | --- |
| Inventory | Captured the pre-refactor files and import locations, established TypeScript baselines, and documented the final moves and changes. |
| Express foundation | Extracted API composition, request context, rate limiting, safe logging and error normalization. Added bounded connection pools and HTTP shutdown. |
| Tenancy | Separated business branding from outlets. New businesses can register against a freshly migrated database and receive a main register, bar and kitchen. |
| Restaurant operations | Moved catalog, register, counter sales, receipts and prep route handlers to their owning domains. Replaced the counter schema dependency with domain schemas. |
| Billing and payments | Moved merchant configuration, tender/verification, checkout and settlement routes to payments. Added the fiscal preview and PDFs to billing. |
| Clients | Split mixed feature folders and services by domain. Both clients use the correct provider checkout methods and load fiscal documents from the same API. |
| Database | Grouped Prisma models without changing table names. Shipped an additive checkout migration. |
| Delivery | Added Docker Compose, same-origin Nginx and CI configuration. Recorded verified checks and integration limitations. |

## Upgrade an existing deployment

1. Take a PostgreSQL backup and rehearse its restore.
2. Keep the existing server secrets and database connection settings. See [secrets management](../security/secrets-management.md).
3. Run `npm ci`, `npm run db:generate` and `npm run db:migrate` from `backend/`. Apply only pending migrations. The current history contains 16 migrations.
4. Deploy the backend before clients that use /api/v2. Enable temporary v1 compatibility if older clients rely on the original response format. See the [API migration guide](api-response-migration.md).
5. Confirm readiness, staff sign-in, a test checkout, scheduled order preparation and a fiscal PDF before expanding rollout.

See the [file moves](file-moves.md), [changed files](changed-files.md), [verification results](validation-results.md), and [remaining work](known-limitations.md).
