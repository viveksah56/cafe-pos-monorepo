# Backend, business logic, API responses and authentication

The router in backend/src/routes/v1.routes.ts composes 121 operations. app.ts mounts the same router at /api/v2 and /api/v1. ENABLE_LEGACY_API_V1 changes only v1 serialization. The application JSON writer in shared/http/api-response.ts provides UTC metadata, stable codes and request ID. Cursor operations pass pagination in meta. Existing 204/HEAD and binary/CSV responses retain their transport rules.

| Audit point | Code and result |
| --- | --- |
| Success and pagination | shared/http/api-response.ts and test/unit/api-response.test.ts cover accepted, created, primitive, null and empty offset responses. Offset helpers are available. Current paged reads use cursor pagination. |
| Errors | error/app.error.ts, error-handler.ts, error-normalizer.ts, validation.error.ts and prisma.error.ts handle typed errors, cap and sanitize field issues, map known Prisma conflicts, reject malformed/oversized bodies and avoid leaking raw messages. |
| Correlation and replay | middleware/request-context.middleware.ts generates the same ID for both headers and the envelope. Stored commands retain their domain result and receive fresh request metadata. |
| Contract | Mounted methods and paths match 121 OpenAPI operations. Integration fixtures assert the envelope for exercised responses. Response-schema execution against all operations and legacy client rollout are still unverified. |
| Authentication | auth/password.ts uses salted scrypt and constant-time comparison. auth/session.service.ts resolves active business, outlet memberships and permissions, hashes bearer session tokens and handles expiration/revocation. auth.controller.ts marks production cookies Secure, HttpOnly and Lax. |
| Authorization | access-control/auth-policy.ts checks origin and CSRF for staff mutations. staff/staff.service.ts handles one-time invitations and owner-issued staff password resets. No owner self-recovery delivery, MFA or SSO was found. |
| Sales | orders/sales.service.ts prices from outlet menu, writes scoped tickets and consumes ingredients inside transactions. It does not apply configured outlet tax or alternate currency. |
| Finance | billing/bills/bills.service.ts allocates integer paisa and requires confirmed balance for issue. payments/tenders/tenders.service.ts caps refunds. payments/settlements/settlements.service.ts scopes both payment/refund and parent order and reconciles gross, fee, refund and deposit. |
| Fiscal | billing/fiscal/fiscal.service.ts stages an operator-entered tax breakdown and verifies totals. It gates live CBMS by environment and taxpayer settings. |

The test suite covers selected read and write boundaries, including malformed historical stock and settlement relations. It is not an exhaustive route-by-role or race proof. See the [module matrix](../implementation-matrix.md).
