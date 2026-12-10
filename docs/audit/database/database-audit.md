# Database and integrity audit

The recursive schema has 44 models and 16 migrations. See backend/prisma/{schema.prisma,models,migrations}, prisma.config.ts and the generated-client configuration. Slugs, resource registry constraints, foreign keys, provider-reference uniqueness, integer paisa and partial indexes support the domain. PostgreSQL serializable transactions protect command replay and coupled financial and stock writes.

Four disposable databases each applied all migrations. Existing local migration status and a read-only Prisma comparison passed with zero drift. No migration was applied to the existing database during this audit. Restore and larger-data upgrade rehearsals remain unverified.

Application queries enforce most outlet rules. Independent foreign keys can represent malformed cross-outlet associations in imported data, so payment and settlement queries check the parent. These cases have negative fixtures. General row-level security is absent. Require equivalent scope checks or composite constraints before adding direct database writers.
