# Domain boundaries

| Domain | Owns |
| --- | --- |
| Auth, access control, staff | Sessions, identity, membership administration and permission enforcement |
| Tenants, outlets, platform | Business onboarding and branding, outlet settings and platform administration |
| Catalog, orders, kitchen, tables | Menu, sales, held and scheduled orders, prep tickets and floor service |
| Billing | Bills, receipts, tax invoices, credit notes and fiscal PDFs |
| Payments | Merchant configuration, encrypted credentials, tender lifecycle, provider checkout and reconciliation records |
| Cash register | Registers, drawers, movements and cash daybook |
| Inventory, procurement, equipment | Ingredients, movements, transfers, suppliers, purchasing and equipment |
| Guest ordering | Scoped guest menu, table ordering and tracking |
| Reports, audit, devices, health | Reporting, audit trails, device enrollment and readiness |

The routes are assembled under `backend/src/routes/v1.routes.ts`. Existing names such as `/counter/menu` and `/billing/tenders` remain stable. Services own business workflows, including table operations, reservations, fulfillment, stock commands, tenant branding, roles, settlement and fiscal submission. Repositories encapsulate the larger data access patterns and reusable scoped lookups. Simple data access can stay with the owning service.

React puts pages, components, and HTTP services in the owning feature. Shared shadcn primitives live under `frontend/src/components/ui`. Flutter places data access and presentation under the owning feature and reuses `core/api/cafe_api.dart` for authenticated transport, CSRF, timeouts and error translation.
