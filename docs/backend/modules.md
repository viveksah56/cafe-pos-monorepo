# Express module responsibilities

Mounted operations are indexed by source in the [API route index](../api/routes.md). Request and response schemas are in [OpenAPI](../api/openapi.json).

| Directory | Runtime responsibility |
| --- | --- |
| `access-control` | Role grants, presets, custom roles, and staff/outlet authorization policies |
| `audit` | Structured events, scoped history, and outcome and device summaries |
| `auth` | Login, session cookies, password changes, reset handling and registration entry point |
| `billing` | Bill allocation, settlement requirement for receipt issuance, receipt history, fiscal documents, and PDFs |
| `cash-register` | Registers, drawers, drawer movements, expected cash, and daybook |
| `catalog` | Outlet products, variants, and modifiers |
| `devices` | Enrollment, revocation, rotation, and scoped device sessions |
| `equipment` | Staff-facing setup and equipment reads |
| `guest-ordering` | Table menu capability, guest requests, acceptance and tracking |
| `health` | HTTP liveness and PostgreSQL readiness |
| `inventory` | Stock balances, movement history, recipe assignment and outlet transfers |
| `kitchen` | Preparation stations, ticket state changes and expo handoff |
| `orders` | Counter sales, order pricing, cart holds and scheduled fulfillment |
| `outlets` | Authorized outlet directory, provisioning and outlet settings |
| `payments` | Merchant configuration, encrypted credentials, checkout, tenders, refunds, settlement and floor cash |
| `platform` | Privileged cross-business metrics and tenant activation or suspension |
| `procurement` | Purchase orders, approval, and partial receiving |
| `reports` | Dashboard, daily sales, outlet summary and CSV exports |
| `staff` | Invitations, membership changes and reset-token issuance |
| `suppliers` | Business-scoped supplier reads and creation |
| `tables` | Floor operations, reservations and guest visit transitions |
| `tenants` | Tenant registration transaction and business branding |

`src/routes/v1.routes.ts` composes the domain routers for both mount prefixes. HTTP helpers, database infrastructure and shared security primitives have separate homes. Keep financial invariants within transactional domain services. Use the [source tree](../structure/backend.md) for exact filenames.
