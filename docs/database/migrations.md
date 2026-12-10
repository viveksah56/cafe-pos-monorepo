# PostgreSQL migrations

Prisma reads `backend/prisma/schema.prisma` and discovers model files recursively. The 44 existing models are grouped by domain. Guest orders and inventory recipes now sit with their owning features. Moving a model file keeps its PostgreSQL table, keys and relationships intact.

Run `npm run db:generate` from `backend/` to regenerate the client. Run `npm run db:status` to inspect the target and `npm run db:migrate` to apply pending migrations.

The only new migration, `20261129000100_payment_checkout_expiry`, adds a nullable `checkout_expires_at` to `billing_tenders`. It stores the expiration returned by Khalti. Older tenders keep their existing records and have an unknown expiration. They can still be verified with the provider. The previous migrations and their checksums are retained. The outlet gateway model maps the existing foreign key and unique constraint names explicitly.

Back up production PostgreSQL, test the restore, and apply the migration before deploying the application. To verify a fresh install, use the [disposable test database runner](../testing/backend-testing.md).
