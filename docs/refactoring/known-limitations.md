# Remaining work and operating limits

| Area | Current behavior | Remaining work |
| --- | --- | --- |
| Fiscal | Authorized users can prepare, preview and export stored invoices and credit notes. The deployment can enable CBMS with the outlet's taxpayer configuration. | Verify submissions with the taxpayer's approved setup and actual printer drivers. A preview or local QR does not certify a document with IRD. |
| Gateways | eSewa and Khalti have server-side verification and per-outlet merchant settings. Fonepay, NEPALPAY and Stripe have no active adapters. | Validate eSewa and Khalti with approved merchant accounts. Activate other providers only after obtaining supported specifications and credentials. |
| Payment reconciliation | Ambiguous initiation remains reserved for staff review. A stored checkout claim prevents repeat upstream initiation for the same tender. | Add a reconciliation operator flow and durable retry scheduling. Add credential version history if merchants must rotate keys while payments are pending. |
| Tenant isolation | Scoped permissions and queries guard resources. PostgreSQL constraints preserve referential integrity. | Extend negative tests to every module and consider transaction-local row-level security after proving compatibility with pooling. |
| Scalability | The API uses shared sessions and idempotency records in PostgreSQL. Sign-in limits use in-process counters. | Configure shared rate limiting before running multiple public replicas. Measure report/query performance and rehearse backup and recovery. |
| Module decomposition | API modules and clients are grouped by feature. Some feature workflows intentionally share screen and transport components. | Extract repositories or smaller services when their business rules or testing require it. |
| Native mobile | Flutter analysis, tests and an asset bundle build were verified locally. | Run signed Android and iOS builds on configured native toolchains and verify physical receipt printing and platform share actions. |
| Deployment | CI and Compose definitions are included. | Run GitHub Actions and exercise the container stack on a host with Docker. Validate edge TLS and backups before using production data. |
| Product roadmap | Operational café workflows and the role-based platform dashboard exist. | Add SaaS subscription charging, notifications, and optional worker/outbox processing as distinct requirements. |
