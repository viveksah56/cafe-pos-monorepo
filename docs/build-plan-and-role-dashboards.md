# Cafe Pos Build Plan and Role Dashboards

The planning table below describes target designs. See [local operations](local-operations.md) for current role access and screens.


Cafe Pos has **12 default role presets**. **Ten are staff roles**, **one is a customer role**, and **one is a non-human device or integration role**. Custom staff roles can add capabilities or narrower assignments. Use one React app, shared layout primitives, and role-specific landing pages.

## Implemented screens

The local pilot adds `/outlets/:outletSlug/pos`, `/outlets/:outletSlug/prep`, and `/outlets/:outletSlug/menu` to the staff and outlet workspace. The cashier and supervisor share the counter screen. Preparation and expediting share the station board. The expanded [local operations guide](local-operations.md#cafe-pos-local-operations) lists the current screens for every role, including floor, guest ordering, stock, and store equipment.

## Planned dashboard and outlet map

| Preset | Default frontend | Outlet context | Main dashboard content and actions |
| --- | --- | --- | --- |
| Platform Admin | `/platform` | Platform-wide access with `platform.manage`. | Tenant directory and activation or suspension. |
| Owner | `/overview` | All permitted outlets or one selected outlet. | Net sales and collections, branch comparison, approvals and exceptions, access, business settings and integrations. |
| Outlet Admin | `/outlets/:outletSlug/manage` | Only assigned outlets. | Setup gaps, current menu, active channels, printers and terminals, staff invitations and local roles. Publish a menu and test a device. |
| Shift Manager | `/outlets/:outletSlug/shift` | Work in an assigned outlet with an active business date. | Open orders, blocked tickets, pending payments, approvals, drawer variances and handover. Review and close within an assigned approval limit. |
| Billing or Cashier | `/outlets/:outletSlug/pos` | Assigned outlet and register. Show one clear current drawer. | Product search, favorites, modifiers, cart, totals, hold, send to prep, choose tender, invoice, refund request, and drawer close. |
| Server | `/outlets/:outletSlug/floor` | Assigned outlet and optional dining area. | Floor map, status by table, reservations, guest count, open balances where permitted, new rounds, ready dishes, and authorized table moves. |
| Kitchen or Barista | `/outlets/:outletSlug/kds/:stationSlug` | One outlet and a permitted station for a device or operator. | Queue lanes, quantities, modifiers, allergy notes, ticket age, start, ready, and acknowledgement of changes. |
| Expeditor | `/outlets/:outletSlug/expo` | One outlet with its relevant stations. | Handoff queue grouped by order, station readiness and outstanding items. Pack, label and hand over when requirements are met. |
| Stock Clerk | `/outlets/:outletSlug/inventory` | Assigned stock locations. Transfers show permitted destination locations. | Low stock, count tasks, PO receiving, goods in transit, waste, new transfer and production where authorized. |
| Finance | `/finance` | Assigned outlets individually or consolidated when granted. | Sales versus collections, provider payouts, fees, exceptions, journals, drawer differences, receivables and exports. |
| Guest or Customer | `/m/:token`, `/track/:token`, `/account` | Menu chooses the ordering outlet. Tracking and account views apply the guest's own scope. | Browse items, choose milk or extras, add to basket, pay, track, view receipts and points if enabled. |
| Device or Integration | No general staff dashboard. Use an enrolled station surface or an authorized admin status page. | Bound to its enrolled outlet/device/station. | Device status, local print queue and connection or callback telemetry. Device credentials make scoped requests. Staff diagnose through outlet management. |

The selected outlet appears in the route and shell for operational staff views. For business-wide reporting, let the active filter be `all` or an authorized outlet slug. `all` is a report filter and has no resource row. Shared applications such as order detail, invoices and reports remain reachable by the relevant permitted roles. The server evaluates the requested outlet, action and resource every time.

Seed one reserved slug for each built-in preset. Use `role-owner`, `role-outlet-admin`, `role-shift-manager`, `role-cashier`, `role-server`, `role-kitchen`, `role-expeditor`, `role-stock-clerk`, `role-finance`, `role-customer`, and `role-device`. Memberships reference role slugs. Outlet grants, station access and approval limits stay on assignments.

## React layout and navigation

- **Business and outlet administration.** Shared header with outlet selector, business date and identity. Use left navigation for overview, operations, inventory, finance, people and settings based on grants.
- **Counter and floor.** Keep the current outlet and register or area visible. Use an independent cart and order workspace. On mobile, move cart and payment into dedicated routes or full-height sheets that preserve the draft.
- **Kitchen and expo.** Use kiosk layouts with station, connection status and oversized touch controls. Show changes and missing items ahead of background metrics.
- **Guest.** Use a mobile ordering layout with the outlet or table context, menu sections, an accessible cart, and order status. Keep guest tracking tokens scoped and distinct from resource slugs.
- **Device and integrations.** Use a compact equipment status view within authorized admin navigation. Enrolled devices and webhook credentials use scoped operations.

Switching outlet closes or resolves active workflows under policy before changing context. Invalidate outlet-scoped query caches, replace the active KDS stream, restore permitted station or register context, and refresh action grants. Preserve a held draft inside its original outlet. Authentication and authorization checks always precede mounting a privileged dashboard.

## Build plan

| Stage | Deliverable | Roles and dashboard rollout | Acceptance gate |
| --- | --- | --- | --- |
| Foundation | Vite app, Express API and PostgreSQL migrations. Global slug registry, outlet membership, scoped navigation and demo data. | Owner, Outlet Admin, and enrollment diagnostics. | Same-name outlets and products receive different slugs. Rename preserves resource links. Direct access to an unassigned outlet fails. |
| Counter pilot | Menu and variants, staff login, open drawer, counter cash checkout, receipts, split bar and kitchen tickets, device status. | Cashier, Kitchen or Barista, Expeditor and Shift Manager. | One order reaches two stations once. Checkout retries preserve one invoice and one set of tickets. Drawer reconciles. |
| Table and QR | Tables, reservations, order rounds, table QR, customer status, partial bills, payment provider integration. | Server and Guest or Customer. | QR and staff orders use the same kitchen routing. A scope-limited guest sees their own status. Partial settlement and late payment are recoverable. |
| Inventory and finance | Recipes, goods receipts, waste, transfers, journal and settlement records, reports. | Stock Clerk and Finance. | A product sale traces to ingredients, a transfer retains in-transit count, and provider fees reconcile to the deposit. |
| Multi-outlet validation | Consolidated reporting, outlet overrides, cross-outlet transfers, accessibility, support and recovery drills. | Recheck all nine staff dashboards, guest routes and diagnostic view. | Role and outlet scope hold across direct links, exports, streams and device credentials. Restore backup and reconcile a sample day. |

## First implementation tickets

1. Build slug allocation, constraints and seed fixtures. Document what can be renamed and what remains stable.
2. Add Express session and permission middleware, the React role router, and the outlet selector with scoped caches.
3. Implement the Owner overview, outlet device setup, and the first register workflow using fixture data.
4. Connect catalog, acceptance and dispatch to Cashier, Kitchen and Expeditor screens.
5. Add invoice issuance and cash close, then give Shift Manager the review queue.
6. Ship remaining roles in the order above, with separate permission and scope tests for each dashboard.

See [Frontend design](frontend/feature-architecture.md), [PostgreSQL slug rules](database/schema.md#globally-unique-resource-slugs), and the [OpenAPI contract](api/openapi.json).
