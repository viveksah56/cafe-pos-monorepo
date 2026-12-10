# Cafe POS — Dashboard-to-Role Inventory & Access Matrix

| Dashboard | Primary Role(s) | Route | Required Permissions | Primary API(s) |
|---|---|---|---|---|
| Platform | `role-platform-admin` | `/platform-admin/dashboard` | `platform.manage` | `GET /platform/overview`, `GET /dashboards/platform` |
| Business | `role-owner`, `role-outlet-admin` | `/app/dashboard` | `reports.sales.read`, `outlet.read` | `GET /dashboards/summary` |
| Outlet | `role-shift-manager`, `role-owner` | `/app/manager/dashboard` | `floor.view`, `drawer.view`, `reports.sales.read`, `outlet.read` | `GET /dashboards/summary` |
| Cashier | `role-cashier` | `/app/pos` | `outlet.read`, counter sale permissions | `GET /outlets/:slug/pos/*` |
| Waiter | `role-server` | `/waiter/dashboard` | `outlet.read`, `floor.view` | `GET /outlets/:slug/tables` |
| Kitchen (KDS) | `role-kitchen`, `role-expeditor` | `/kitchen/display`, `/outlets/:slug/expo` | `outlet.read`, `station.view`, `ticket.view` | `GET /outlets/:slug/kitchen/*` |
| Inventory | `role-stock-clerk` | `/outlets/:slug/inventory` | `outlet.read`, `stock.view` | `GET /outlets/:slug/inventory`, `GET /dashboards/role-summary` |
| Procurement | Purchasing staff / Manager | `/outlets/:slug/purchasing` | `outlet.read`, `purchase.view` | `GET /outlets/:slug/purchasing` |
| Finance | `role-finance` | `/reports` | `reports.sales.read` | `GET /reports/*` |
| Customer & Loyalty | Authorized staff | `/customers` | `order.create` | `GET /businesses/:slug/customers` |
| Delivery | Dispatcher | `/outlets/:slug/delivery` | `outlet.read`, `delivery.view` | `GET /businesses/:slug/deliveries` |
| Guest / Customer | Guest / Customer | `/guest/menu`, `/guest/track` | Public / visit token | `GET /guest/*` |
