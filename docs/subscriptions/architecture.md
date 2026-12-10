# Subscription architecture

The subscription module owns the commercial product catalog, one current subscription per business, lifecycle events, software invoices and platform payment attempts. Restaurant payment credentials, outlet taxes, invoices, tenders, settlements and revenue remain in their existing domains. Subscription status has no effect on restaurant operations or staff access in SAAS-001.

| Area | Files |
| --- | --- |
| Backend | `backend/src/modules/subscriptions` contains the routes, scoped orchestration, plan service, lifecycle invariants, billing and scheduled processing. |
| Persistence | `backend/prisma/models/subscriptions` contains eight models. `20261130000100_platform_subscriptions` adds the new tables and constraints without assigning existing businesses to plans. |
| Web | `/pricing` is public. `/app/subscription` is owner-only. `/platform-admin/subscriptions` provides the platform plan, subscriber and revenue workspace. |
| Flutter | Account → Subscription gives owners read-only plan information, renewal dates and invoice history. |

`business_subscriptions.business_slug` is unique. Subscription history remains in append-only events and financial records. An invoice references the subscription and its business through a composite foreign key. One open invoice per subscription and one active or confirmed payment attempt per invoice are enforced in PostgreSQL. Hashes of scoped idempotency keys, provider references scoped to the platform merchant, and serializable transactions protect command replays.

Business endpoints derive their access from the current authenticated owner session and a matching business slug. Platform administration requires the preset `platform.manage` permission. Cookie-authenticated mutations use approved Origin, CSRF and an `Idempotency-Key`. Subscription events record actor and request reference when a staff action is involved.

SAAS-002 will consume versioned features and limits and enforce them at existing application boundaries. Existing businesses without a record must follow an approved onboarding policy before enforcement. [API](../api/openapi.json) · [Commercial policy decisions](commercial-policy.md)
