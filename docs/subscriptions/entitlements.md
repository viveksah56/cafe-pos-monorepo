# Subscription entitlements

Commerce authorizes an already authenticated, tenant-scoped and RBAC-authorized operation. Entitlements cannot grant a role or permission.

## Rollout and effective dates

`SUBSCRIPTION_ENFORCEMENT=off` is the default. `managed` enforces the controls for businesses with subscription records and requires a published plan for new signups. Existing businesses without a subscription retain their previous access. Signup validates the plan's limits on the owner, first outlet and default register inside the registration transaction. No plan assignment or backfill runs automatically.

| Stored state | Mapped new operations in managed mode |
| --- | --- |
| Trialing | Selected plan applies before the trial deadline. |
| Active | Subscribed plan applies during the paid term. |
| Past due | Subscribed plan applies until the configured grace deadline. |
| Expired or effectively cancelled | Restricted. |
| Suspended | Restricted by commercial policy. Tenant administrative suspension has its existing authorization behavior. |
| Pending | Restricted until a trial or paid term is active. |

Server time determines the effective result when the job is late. A matching verified, prepaid renewal takes effect at the term boundary. A future selection alone has no effect. Reads use PostgreSQL directly. There is no server-side entitlement cache.

Approve trial, grace, legacy enrollment, paid onboarding, and downgrade rules before enabling managed mode. Review existing plan versions for the supported entries and apply the same setting across replicas.

## API and clients

- `GET /api/v2/businesses/:businessSlug/subscription/entitlements` returns effective access, subscribed version and feature availability for staff with outlet.read in the specified business. Owners also receive quota usage.
- `GET /api/v2/businesses/:businessSlug/subscription/usage` returns the same usage object to an owner. A foreign business returns 404.

React uses business-and-user-scoped query keys and refreshes after relevant writes, entitlement denials, and window focus. Flutter's read-only subscription panel refreshes when the business or API scope changes, on resume, and after entitlement denials while mounted. Neither client supplies authoritative usage values.

Staff mutation denials are audited with an application code and request reference. Subscription transitions and version publications retain their existing audit history. There is no override interface. [API contract](../api/openapi.json)

## Denial responses

| Codes | HTTP status |
| --- | --- |
| SUBSCRIPTION_REQUIRED, SUBSCRIPTION_EXPIRED, SUBSCRIPTION_SUSPENDED, FEATURE_NOT_AVAILABLE | 403 |
| PLAN_OUTLET_LIMIT_REACHED, PLAN_STAFF_LIMIT_REACHED, PLAN_REGISTER_LIMIT_REACHED, PLAN_DEVICE_LIMIT_REACHED | 409 |
| ENTITLEMENT_CONFIGURATION_INVALID | 503 for an unusable subscribed configuration, or 400 when publishing malformed entries |

Downgrades report over-limit usage and block further creation through the applicable quota code.
