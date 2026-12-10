# Backend, React, and Flutter refactoring

## Backend

- Shared validation, token generation, pagination, business dates, serializable transactions, and command replay have explicit homes under `shared` and `infrastructure`. These functions no longer live in the auth module.
- Authorization checks and idempotency keys stay at the same HTTP boundaries. Domain services own the effects of commands such as booking, table moves, fulfillment, inventory, billing and settlement.
- Receipt history and cash refunds moved from cash-register routing to billing. Dine-in cash payment moved to payments. Role management moved from staff routing to access control. These routes retain their public paths.
- Reporting repositories own the dashboard, outlet statistics, sales and daybook reads. Services combine result sets into the existing DTOs. Other repositories cover scoped feature reads, including procurement, transfers, receipts, fiscal documents and reservations.
- `backend/src/error` contains the application error class, compatibility `Problem` class, Prisma translation, request-body error normalization and the correlated HTTP response. Stable error codes are retained. The v2 response envelope and temporary v1 compatibility are documented in the API migration guide.
- Removed the redundant HTTP and router exports, unused validation middleware, and unregistered provider stubs. Unsupported providers still return the established gateway-registry error.

## React

- Each feature owns its active pages, components, API services, hooks, types and validation as needed. Tenant branding and platform administration have separate API clients and hooks.
- Session DTOs, POS sale input, menu products, register/drawer data, kitchen tickets, receipt DTOs and fiscal types have independent modules.
- Removed unused routing and dashboard re-exports, an unused shared dialog and an unused sidebar store. The public URLs and permission-based workspace composition remain in the application router.
- The shadcn primitive files and theme stylesheet retain their original bytes for this phase.

## Flutter

- Feature directories organize screen and widget code under `presentation`, with feature models and API methods under `data`.
- Auth, staff, audit, outlets and reporting API extensions reuse the shared `CafeApi` transport and session. Request cookies, origin, CSRF, error translation, and pagination remain centralized.
- Receipt detail and the POS item editor are separate presentation components. The POS models are separate from the shared JSON and money helpers.
- Android and iOS project files retain their existing integrations.

See [API errors](../backend/error-handling.md), [file trees](../structure/README.md), [file move history](file-moves.md), and [current validation](validation-results.md).
