# Cafe POS HTTP API

The [OpenAPI contract](openapi.json) lists the 121 mounted operations under `/api/v2`. See the [route index](routes.md) for the owning Express router. The web and Flutter apps use v2. The server can temporarily preserve the earlier v1 format during upgrades. [API migration](../refactoring/api-response-migration.md)

## Requests and responses

- Staff authenticate with the HttpOnly session cookie. Staff mutations use the configured origin and the session's `X-CSRF-Token`. Include `Idempotency-Key` on operations that declare it. Reuse the key for transport retries of the same command.
- Device credentials, guest visit and tracking tokens, and customer checkout links are separate scoped credentials.
- Send JSON with `Content-Type: application/json` when providing a request body. Money is expressed in integer paisa. Resource identifiers are slugs.
- JSON uses [the shared envelope](response-format.md). Use the HTTP status and [application code](response-codes.md) for recovery. Read the next cursor from `meta.pagination.nextCursor`.
- A successful checkout or verification API operation can still describe a pending tender. Billing confirmation uses server-side provider verification.
- See [media and body exceptions](response-exceptions.md) for CSV, PDF and 204 responses.

## Operations

| Route family | What it serves |
| --- | --- |
| `/auth`, `/staff`, `/roles` | Registration, staff sessions, credential changes, invitations and permissions |
| `/business`, `/outlets`, `/platform`, `/audit` | Tenant setup and administration, outlet access, and scoped activity logs |
| `/outlets/{outletSlug}/counter`, `/billing` below an outlet | Counter catalog, drawers, sales, bill allocation, tenders, receipts and fiscal documents |
| `/outlets/{outletSlug}` operational routes | Table service, preparation, expo, fulfillment, stock, purchasing and equipment |
| `/guest`, `/payments/checkout`, `/devices` | Public guest links, short-lived customer checkout and enrolled devices |
| `/dashboards`, `/reports`, `/health` | Scoped summaries and application health |

For working procedures, see [local operations](../local-operations.md) and [billing](../billing.md).
