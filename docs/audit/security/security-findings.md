# Security and tenant isolation

| Severity | Evidence | Impact and treatment |
| --- | --- | --- |
| RESOLVED, dependency advisory | Effect 3.22.1 verified in full and production backend graphs. | Clean scans and Node 24 compatibility verified. [SEC-001](../implementation/sec-001.md) |
| MEDIUM, production configuration gap | backend/src/config/env.ts accepts an HTTP public origin and optional AUTH_TOKEN_SECRET even in production. Payment encryption validates its key on use. | Fail fast for the features enabled in production and verify HTTPS and proxy behavior at ingress. |
| MEDIUM, multi-replica throttling | middleware/rate-limit.middleware.ts uses default process-local storage. | Establish a shared ingress limiter or a distributed limit before horizontally scaling public routes. |
| MEDIUM, audit data governance | modules/audit/audit.controller.ts exposes authorized event identities and device metadata. | Document retention, access and export policy. No operational expiry job was demonstrated. |
| INFORMATIONAL, selected tenant isolation verified | auth/session.service.ts, access-control/auth-policy.ts, outlets/outlet-policy.ts and tenancy tests. | Foreign outlets and malformed parent relations were rejected in tested cases. Expand negative cases across all high-value reads/writes. |

Checked Git ignore/tracking status of local env files without exposing values. Use distinct server-side auth and encryption keys. Permission checks are server-side; UI guards support navigation. Parameterized Prisma raw queries were inspected in reporting. No exploitable tenant break or credential disclosure was established in this audit. Dependency scanning does not constitute a security proof.
