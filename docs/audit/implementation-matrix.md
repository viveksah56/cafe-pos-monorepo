# Implementation matrix

Each row is one bounded capability, not one module or a percentage of features. COMPLETE_VERIFIED indicates successful relevant checks at the tested layer. It does not imply full real-browser, device or provider coverage.

| Module or capability | Backend | React | Flutter | Database | API | Tests | Status | Outstanding |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Auth and staff credentials | Session and invitations | Sign-in, signup, reset | Staff session and forms | users, staff_sessions, invitations | auth and staff | Auth, Flutter widgets | COMPLETE_VERIFIED | Local flows. Owner self-recovery/MFA remain separate. |
| Tenants and outlets | Registration and settings | Tenant signup and outlet directory | Outlet list/settings | businesses, outlets, memberships | business/outlets | Tenancy | COMPLETE_VERIFIED | Core provisioning only. Financial configuration gaps below. |
| Access control and roles | Presets and scoped grants | Role editor and protected routes | Role and capability workspace | roles and membership tables | roles and scoped routes | Auth, tenancy | COMPLETE_VERIFIED | Selected grant and scope tests. |
| Audit | Scoped append-only events | Audit page | Audit workspace | audit_logs | audit | Audit | COMPLETE_VERIFIED | Retention operations separately partial. |
| Platform administration | Directory and suspension | Platform dashboard | Platform screen | businesses, resource_slugs | platform | Assignment policy tested, status mutation untested | PARTIAL | Full directory read; no paid account lifecycle. |
| Catalog | Outlet menu, variants/modifiers | Menu editor | Menu workspace | products, modifiers, variants | counter/menu | Counter | COMPLETE_VERIFIED | Core create/update and sale linkage; advanced catalog optional. |
| Orders | Counter, holds, scheduled | Counter and fulfillment | Counter and scheduled | orders, order_lines, held/scheduled | counter, fulfillment | Counter | COMPLETE_VERIFIED | Core workflows; tax/currency audited separately. |
| Kitchen and expo | Stations, tickets and handoff | Station board | Prep and handoff | stations, tickets | prep/expo | Counter, Flutter prep | COMPLETE_VERIFIED | Operational printing remains unverified. |
| Tables and reservations | Rounds, moves and bookings | Dining floor | Dining floor | dining_tables, reservations | floor | Counter | COMPLETE_VERIFIED | Core local tables and reservations. |
| Guest ordering | Visit and tracking capabilities | Guest menu and track | N/A staff client | guest_orders, dining_tables | guest | Counter | COMPLETE_VERIFIED | Web guest browser E2E remains separate. |
| Cash and drawers | Cash, opening, movement, close | Counter and daybook | Counter and daybook | drawers, movements | counter/drawers | Counter, Flutter daybook | COMPLETE_VERIFIED | Local cash workflow. |
| Bills and receipts | Split/confirmation/issue/refund | Billing and receipt screens | Billing and preview | bills, invoices, refunds | billing and receipt | Counter, Flutter | COMPLETE_VERIFIED | Bounded NPR runtime flow. |
| Currency policy | NPR validation and sale/payment gates | Fixed currency and explicit legacy review | Fixed currency and explicit legacy review | Existing settings preserved | Registration, outlets, orders and tenders | PostgreSQL, React and Flutter | COMPLETE_VERIFIED | Review target deployments for non-NPR settings. |
| Tax policy | Safety gates and exact arithmetic | Review controls and fiscal history | Review controls and fiscal history | Existing financial records preserved | Scoped 409 responses | Unit, PostgreSQL and client checks | PARTIAL | Approved policy and immutable tax snapshots remain open. |
| Merchant credentials | Outlet-bound encryption | Gateway settings | Gateway settings | outlet_payment_gateways | billing/gateways | Credential, tenant, Flutter | COMPLETE_VERIFIED | Local credential management; live account access separate. |
| Khalti and eSewa | Hosted checkout and lookup | Hosted checkout dialog | Hosted link/QR | billing_tenders | checkout/verify | Mocked Counter | PARTIAL | Live merchant qualification and recovery. |
| Fonepay and NEPALPAY | Reserved method identifiers | Unsupported | Unsupported | No active provider profile contract | Unavailable | Registry guards | EXTERNAL_BLOCKER | Approved contracts and test credentials absent. |
| Settlements | Manual matching and scoped claims | Settlements | Settlements | billing_settlements | settlements | Counter and tenant | COMPLETE_VERIFIED | Reconciliation recording, provider payout delivery excluded. |
| Fiscal documents | Prepare, preview, send gate | Preview and PDFs | Preview/print/share | fiscal_documents | fiscal/PDF | PDF Counter, Flutter preview | PARTIAL | Approved live taxpayer rehearsals outstanding. |
| Inventory | Recipe usage, balances and transfers | Inventory and transfer pages | Inventory and transfers | recipes, stock_items, movements/transfers | inventory | Counter and tenant | COMPLETE_VERIFIED | Core local stock. |
| Procurement and suppliers | Supplier PO/approval/partial receiving | Purchasing | Purchasing | suppliers, purchase_orders, purchase_lines | procurement, suppliers | Counter, Flutter receiving | COMPLETE_VERIFIED | Core purchase workflow. |
| Devices and equipment | Enrollment, token and settings | Equipment | Equipment | devices | devices and equipment | Auth integration | COMPLETE_VERIFIED | Scoped credential workflow; physical fleet unverified. |
| Reporting | Scoped dashboard, daybook, sales | Reports/CSV | Reports and receipt history | Existing invoice/order/tender tables | reports and outlet summaries | Counter, Audit | COMPLETE_VERIFIED | Local aggregates. Load baseline absent. |
| Health and API envelope | Health and shared response | Readiness/parser | Readiness/envelope | Read-only database readiness | health, all JSON operations | Startup smoke and parser suites | COMPLETE_VERIFIED | 121 operation paths matched; full runtime contract coverage absent. |
| Subscriptions | No lifecycle service | No plan UI | No subscription UI | Absent | Absent | None | MISSING | SAAS-001. |
| Plan entitlements | No plan policy | No plan restrictions | No plan restrictions | Absent | Absent | None | MISSING | SAAS-002. |
| Production deployment and releases | Fail-fast production configuration and trusted ingress checks | Default and credentialed HTTPS origin builds | HTTPS required outside debug | No SEC-002 migration | v2 security envelope tested | Local production API test, ingress syntax CI configured | EXTERNAL_BLOCKER | Staging TLS, shared throttling, signed builds, Docker and backup/restore. |
| Public dependency posture | Patched Effect in backend | Prior registry scan reported zero | Registry scan not run | N/A | Readiness smoke passed | Full and production npm scans | COMPLETE_VERIFIED | Scope is the reported backend advisory. |
| Offline, loyalty and delivery fleet | No complete implementation | Core scheduled order only | Online staff app | No separate ledger/fleet model | Absent | None | MISSING | Optional product decisions. |

## Status count

The denominator is 29 bounded rows above. Rows are unweighted. This is not a project completion percentage.

- COMPLETE_VERIFIED 20
- EXTERNAL_BLOCKER 2
- MISSING 3
- PARTIAL 4

Backend and data readiness are evidenced by integration/migration tests. Web evidence includes build, parser, Playwright and live OpenAPI tests. The hosted workflow remains an open WEB-001 gate. Flutter evidence is bundle and mocked widget flows, with native packaging held separately. WEB-001 matched 150 mounted v2 operations to OpenAPI and exercised 41 at runtime. Security test coverage is sampled, and supported digital payment and deployment readiness require external evidence.
