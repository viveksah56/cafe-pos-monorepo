# Cafe Pos Development Specification

Build a Nepal café POS that runs counter sales, dine-in, table QR ordering, takeaway, scheduled pickup, delivery, café production, and multiple outlets. Staff must be able to trace each sale from cart and preparation through invoice, payment, stock movements, and the end-of-day close.

This specification uses the publicly documented RestroX feature set and mobile release history as a reference. The web KOT Settings and Release Notes pages require sign-in. Account-specific features, precise RestroX role grants, and web-only release entries remain unverified. Cafe Pos workflows, APIs, schemas, and permissions below are proposed implementation requirements. [RestroX Nepal Help Center](https://www.restrox.com/np/help), [RestroX café guide](https://www.restrox.com/np/blog/cafe-pos-software-nepal), [Public app version history](https://apps.apple.com/np/app/restrox-restaurant-software/id1611549881), [October 2026 app release](https://apps.apple.com/vn/app/restrox-restaurant-software/id1611549881?platform=ipad)

For implementation, start with the [Cafe Pos build documentation](docs/README.md). The selected application stack is **Vite React, Node.js with Express, and PostgreSQL**.

## Contents

- [RestroX platform and Cafe Pos stack](#restrox-platform-and-cafe-pos-stack)
- [Features and modules](#features-and-modules)
- [Roles and permissions](#roles-and-permissions)
- [Working models and staff procedures](#working-models-and-staff-procedures)
- [Data model and API](#data-model-and-api)
- [Reliability and operations](#reliability-and-operations)
- [Build sequence and acceptance](#build-sequence-and-acceptance)

## RestroX platform and Cafe Pos stack

| Layer | Published RestroX information | Proposed Cafe Pos implementation |
| --- | --- | --- |
| Web and server | Nepal's IRD registry lists **RestroX System V2**, enlistment **8101230**, with **Next.js** on the frontend and **Next.js and PostgreSQL** on the backend. | Vite with React and TypeScript for the browser. Node.js with Express for the REST API. Start with a modular server and a separate Node.js worker. |
| Database | PostgreSQL is listed for the registered version. | PostgreSQL as the source of truth for orders, documents, settlements, stock, and audit history. Use constraints, migrations, and transactions. |
| Devices | RestroX advertises web, Android, and iOS access, including tablet, terminal, and kitchen display workflows. | Responsive cashier, public menu, KDS, and back-office surfaces. Add installable or native clients if the hardware and offline requirements warrant them. |
| Printing | RestroX documents QZ Tray for browser-to-printer communication and network or USB printers. | Enrolled desktop workstations with signed QZ Tray requests, versioned templates, and queued print jobs. Validate widths and character rendering on the actual printers. |
| Live updates | RestroX documents live kitchen and order views plus a recent-order offline view. | Authenticated server-sent events with reconnect and snapshot refresh. Use a database outbox for delivery. Cache limited menu and draft data locally using IndexedDB. |
| External connections | RestroX documents configurable digital payments, delivery services, messaging, and enterprise API and webhooks. | Payment, delivery, SMS, email, and fiscal adapters. Store credentials server-side and scope each adapter to the correct merchant and outlet. |
| Hosting and storage | Public references leave the internal schema, cloud hosting, queues, and mobile frameworks undisclosed. | PostgreSQL, app and worker processes, object storage for media and receipts, a secrets store, backups, structured logs, and error monitoring. |

[IRD software registry](https://ird.gov.np/public/pdf/501426892.pdf), [RestroX downloads](https://www.restrox.com/np/download), [RestroX printer setup](https://www.restrox.com/np/blog/the-ultimate-guide-to-restrox-printer-setup-enable-direct-printing-and-kots), [RestroX integrations](https://www.restrox.com/help/restaurant-settings/managing-integrations-and-payment-methods), [Vite guide](https://vite.dev/guide/), [Express 5 guide](https://expressjs.com/en/guide/migrating-5/), [PostgreSQL transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html)

## Features and modules

### 1. Account onboarding and outlet setup

**RestroX features.** Sign-up, personal profile, verified phone, password, PIN and optional passwordless login, business setup, restaurant details, local time zone, branding, subdomain, and ownership transfer.

**Cafe Pos.** Owner creates a business and outlet, then sets legal identity, language and time zone, hours, business-day cutoff, payment accounts, register, and printers. Expose a setup checklist that verifies a published menu, kitchen route coverage, test payments, and one sample order through invoice. Store users, businesses, outlets, verification challenges, sessions, settings, recovery methods, devices, and setup state. Keep customer portal access scoped to customers.

[RestroX getting started](https://www.restrox.com/help/getting-started), [Login and security](https://www.restrox.com/in/help/login-and-security), [Restaurant settings](https://www.restrox.com/help/restaurant-settings)

### 2. Staff, role management, and activity

**RestroX features.** Email or phone invitation, join QR, multi-invite, roles, positions, active, pending and removed users, custom role switches, and activity history.

**Cafe Pos.** Create scoped invitations and expire or revoke them when needed. Assign business, outlet, station, and register access independently from job title. Record schedules or shifts where needed for operations. Revoke sessions after staff removal and preserve the user's identity on historical actions. Role assignments and privileged approvals have actor, target, previous and new state, scope, time, and reason where required. Store memberships, roles, permission codes, grants, invitations, station assignments, shifts, and audit events.

[RestroX staff invitations](https://www.restrox.com/help/getting-started/how-to-invite-staff-to-your-restaurant), [Roles and permissions](https://www.restrox.com/in/help/restaurant-settings/configuring-user-roles-and-permissions)

### 3. Product catalog and menu management

**RestroX features.** Dishes, descriptions, images, pricing and discounts, variants, add-ons, combos, menu sets, categories, submenus, reordering, availability, spreadsheet and image imports, bulk price edits, tax and inventory mapping.

**Cafe Pos.** Use a variant for sizes and modifier groups for required or optional choices such as milk, sugar, shots, and extras. A customizable combo stores the component selections for independent routing, stock, and refunds. Use menu sets to assign catalog sections, prices, hours, and visibility per channel. Give managers a sold-out action and dated price changes. Validate imports and preview differences before publication. Save applied price, product name, modifiers, recipe revision, tax and discount values on the sale when relevant.

[RestroX menu and dishes](https://www.restrox.com/help/menu-and-dishes), [RestroX menu management](https://www.restrox.com/np/feature/menu-management), [Menu imports and bulk pricing](https://www.restrox.com/np/help/menu-management)

### 4. Tables, spaces, reservations, and guest visits

**RestroX features.** Areas, table name and type, seat counts, optional table charge, space totals, bulk table creation, live occupancy, bookings, guest count, table changes and merges, and partial or whole order moves.

**Cafe Pos.** Model the dining visit independently of the physical table. A visit can hold multiple orders and occupy multiple tables. The board shows occupied seats, reservations, preparation progress, and money due. Bookings have time, headcount, contact, optional deposit, capacity, and arrival state. Table changes preserve order, kitchen, and bill history. Prevent accidental overlapping occupancy in a transaction. A move involving partially paid lines must preserve their prior allocations.

[RestroX table and space](https://www.restrox.com/help/table-and-space), [Reservations](https://www.restrox.com/help/order-management/can-we-take-reservations), [Move orders](https://www.restrox.com/help/order-management/how-to-move-orders)

### 5. Guest QR, digital menus, and customer portal

**RestroX features.** Table-specific QR links, layout templates, download and batch printing, mobile menu and ordering, menu grid or list, promotional banners, guest checkout preferences, customer registration and portal visibility.

**Cafe Pos.** A revocable QR token resolves an outlet, table, and menu context. The guest browses current availability, submits an order, and views their own status. Let managers require staff approval or accept automatically according to channel policy. Resolve the table and prices on the server. Verify stale carts against current availability and offer replacements through a fresh quote. A menu QR identifies an ordering context. A payment QR identifies a particular payable amount and reference.

[RestroX table QR](https://www.restrox.com/help/table-and-space/how-to-generate-table-qr-codes), [Customer portal](https://www.restrox.com/help/service-management/configuring-customer-authentication-and-portal), [Digital menu layouts](https://www.restrox.com/help/service-management/setting-digital-menu-layouts)

### 6. Service channels and fulfillment

**RestroX features.** Dine-in, takeaway, pickup, delivery, reservations, active menus by service, channel schedules, delivery QR, delivery charges and fee rules, platform settings, riders, and unpaid delivery checkout.

**Cafe Pos.** Configure channel availability, outlet hours, menu, acceptance mode, minimum or fees when applicable, and whether to collect first. Counter and pickup use a handoff number. Book a time window for scheduled pickup. Delivery uses address, contact, promised time, fee, packing, dispatch, and proof of handoff as appropriate. Track who collects payment on delivery and reconcile those balances through finance. A delivery partner retry must reuse the same mapped order.

[RestroX service management](https://www.restrox.com/help/service-management), [Delivery configuration](https://www.restrox.com/help/service-management/managing-delivery-services), [Mobile release history](https://apps.apple.com/np/app/restrox-restaurant-software/id1611549881)

### 7. Counter POS and order management

**RestroX features.** POS mode, quick billing, live order boards, cart items and notes, customer and staff assignment, new dishes on open orders, KOT history, cancellation, pinning, bulk move, and configurable order actions.

**Cafe Pos.** Provide fast search, categories, favorites, a shared cart, quantity controls, modifiers, draft hold, and quick or full checkout. Make held drafts, accepted orders, and station-dispatched lines visually distinct. Preserve ticket history after edits. The order board shows channel, table or handoff number, assigned staff, promised time, prep state, and payment status. A draft revision prevents two terminals silently overwriting each other.

[RestroX order management](https://www.restrox.com/help/order-management), [POS mode](https://www.restrox.com/help/order-management/using-pos-mode), [Mobile release history](https://apps.apple.com/np/app/restrox-restaurant-software/id1611549881)

### 8. Station routing, KOT, BOT, and KDS

**RestroX features.** Kitchen Order Tickets, Bar Order Tickets, and Kitchen Display System. Settings group ticket types, ticket formatting, and kitchen assignments. Types contain a name, description, printer assignment, and dish count. Print settings expose ticket and date/time fields, table, order type, order taker, line sequence, quantities, dishes, totals, font and preview. Assignment controls cover items, submenus, categories, and unassigned dishes. KDS has station and state filters, per-dish preparation actions, served, print, and a consolidated pending list.

**Cafe Pos.** Define one precedence for routing and show the effective station before menu publication. For example, use product override, then category, then submenu, then the outlet default. An unresolved item blocks dispatch until staff can route it. Generate one station ticket per dispatch and station. Send additions and cancellations as linked changes with affected quantities. Track acknowledgement separately for prep changes. Order-level readiness is derived from outstanding item tickets, and expired or cancelled lines are handled explicitly.

[RestroX KOT settings](https://www.restrox.com/help/restaurant-settings/configuring-kot-settings), [KOT queue](https://www.restrox.com/help/order-management/managing-kitchen-order-tickets-kot), [Kitchen display mode](https://www.restrox.com/help/order-management/using-kds-mode)

### 9. Local printer and document management

**RestroX features.** USB or network printers, paper width, direct-print connection status, automatic bill, consolidated KOT or order-slip output, station assignment, test printers, manual printer selection for a bill, and distinct layouts for tickets, slips, and invoices.

**Cafe Pos.** Enroll a local workstation and map printer aliases to destinations. Preview and print using the same versioned document layout. Support kitchen station output, optional expeditor copies, counter receipt, and front-of-house order slip. Queue new documents by outlet and printer. A job records each attempt and observed result. Label manual copies and use the original document or ticket reference. Hardware checks include the network address, width, fonts, and supported character output. Support fallback to KDS when paper output is unavailable.

[RestroX printer management](https://www.restrox.com/help/restaurant-settings/managing-printers), [Order-slip templates](https://www.restrox.com/help/restaurant-settings/customizing-order-slips), [QZ Tray signing](https://qz.io/docs/signing), [QZ Tray printer status](https://qz.io/docs/printer-status)

### 10. Checkout, bills, invoices, discounts, and charges

**RestroX features.** Quick and full checkout, advance payment, paid or unpaid checkout, discounts and complimentary items, taxable amounts, surcharges, table charges, partial checkout, bill splitting, print or download, and invoice layout settings.

**Cafe Pos.** Calculate a server-side checkout quote at an order revision. Staff can divide the order's financial responsibility by item, seat, equal share, or amount, and can mix tenders for a bill. Allocate shared discounts and tax consistently and allocate rounding residue once. Issue an invoice using legal issuer and sequence configuration. Snapshot numbers, lines, tax, customer and legal details. Create linked corrections with authorized return, void, or credit procedures. Quote, order slip, invoice, and payment receipt have distinct lifecycles.

[RestroX checkout](https://www.restrox.com/np/help/order-management/processing-checkout-and-payments), [Bill splitting](https://www.restrox.com/help/order-management/how-to-split-active-orders-and-bills), [Invoice settings](https://www.restrox.com/help/restaurant-settings/configuring-invoice-settings), [Sales invoices and returns](https://www.restrox.com/help/finance-and-reports/managing-sales-invoices-and-returns)

### 11. Payments, refunds, credit, and settlement

**RestroX features.** Cash, card, bank and configured QR, mixed tenders, advances, outstanding credit, payment in and out, payment allocations, write-offs, sales breakdowns, and settlement. Public checkout guides name Fonepay and NepalPay. Public mobile notes mention eSewa and Khalti integrations and separately describe eSewa for SMS credits. Guest checkout support depends on merchant configuration and product availability.

**Cafe Pos.** Persist the attempt before calling a provider. Confirm against a provider response or verified webhook and match merchant, amount, currency, and reference. Allocate money to bills and carry unused advances as a tracked balance. Store gross tender, change, and net cash received separately. Refund against available quantity and amount with provider status and original sale references. Track write-offs as approved financial adjustments. Reconcile provider transactions to deposits, fees and differences independently of the sale.

[RestroX payment integrations](https://www.restrox.com/help/restaurant-settings/managing-integrations-and-payment-methods), [Checkout and payments](https://www.restrox.com/np/help/order-management/processing-checkout-and-payments), [Payment in and out](https://www.restrox.com/help/finance-and-reports/managing-payment-inflows-and-outflows), [Public mobile notes](https://apps.apple.com/np/app/restrox-restaurant-software/id1611549881)

### 12. Cash drawers, shifts, and daybook

**RestroX features.** Cash, bank and wallet accounts, fund transfers, active and historical daybook, daily close, sales summary, and close email attachments in published notes.

**Cafe Pos.** Open a register session with a counted float. Record receipts net of change, cash refunds, paid-ins, paid-outs, safe drops, and transfers with two account sides. At close, record denominations, calculated amount, counted amount, variance and approver. Carry unresolved orders and digital exceptions to a named handover. An outlet daybook can summarize several closed drawer sessions plus noncash movements and pending settlements. Preserve the report snapshot used to close the day.

[RestroX daybook](https://www.restrox.com/help/finance-and-reports/managing-active-day-books-and-history), [Cash and banks](https://www.restrox.com/help/finance-and-reports/managing-cash-and-bank-accounts)

### 13. Ingredients, recipes, counts, and waste

**RestroX features.** Stock items and groups, opening balance and rate, units, consumption history, recipe links, location inventory, and low-stock alerts.

**Cafe Pos.** Maintain base units, purchase pack conversions, quantity precision, lot and expiry when needed, opening stock, recipe versions, channel-dependent packaging, and a signed movement ledger. For scarce ingredients, reserve at order acceptance and consume once at the configured preparation or assembly event. Release unused reservations after cancellation. If an item was already prepared, account for the physical use and reclassify it as waste when appropriate. Record counts and approved variance adjustments independently of sales.

[RestroX inventory](https://www.restrox.com/help/inventory), [Inventory consumption and alerts](https://www.restrox.com/np/feature/inventory-management), [Stock history](https://www.restrox.com/help/inventory/how-to-add-or-reduce-stock-quantities)

### 14. Purchasing, suppliers, and transfers

**RestroX features.** Suppliers, purchase bills and returns, purchases, location stock, transfers, and purchase orders in version 3.29.1.

**Cafe Pos.** Raise and approve a PO, then record deliveries, short or damaged goods, lot information, and actual quantities received. Match the supplier invoice against received quantities and the agreed price. Handle supplier returns and payable balances through linked records. For an internal transfer, post movement to in-transit and then to the receiving location. Keep differences visible until resolved and retain receipts that were posted in earlier visits.

[RestroX purchase bills and returns](https://www.restrox.com/help/finance-and-reports/managing-purchase-bills-and-returns), [App release 3.29.1](https://apps.apple.com/vn/app/restrox-restaurant-software/id1611549881?platform=ipad)

### 15. Batch production and product costing

**RestroX features.** Batch production, material input, yield, output and costing.

**Cafe Pos.** Load a batch recipe and planned quantity. Record actual inputs, output, rejected quantity, lot, expiry, and production cost. Post consumed inputs and produced output together. Transfer finished goods to cafés through the stock transfer workflow. Set a consistent cost method with finance and capture historical cost when posting consumption, returns, and counts.

[RestroX batch production](https://www.restrox.com/help/inventory/how-to-create-a-new-production-batch), [Batch production and costs](https://www.restrox.com/help/inventory/understanding-batch-production-and-costs)

### 16. Accounting, income, expenses, and party balances

**RestroX features.** Finance dashboard, sales and purchase history, returns, income, expenses, receipts and payments, cash and banks, tax settings, vouchers, chart of accounts, trial balance, profit and loss, balance sheet, tax and party reports, and daily payment summary.

**Cafe Pos.** Post balanced debits and credits under a configured chart. Drive automatic postings from invoices, payment allocations, refunds, purchases, expenses, transfers, and settlements. Allow finance to add approved journals and adjustment entries. Separate collections from revenue, track clearing accounts and supplier or customer balances, and preserve report traceability to source records. Lock a closed accounting period and use the applicable adjustment workflow for later changes.

[RestroX finance and reports](https://www.restrox.com/help/finance-and-reports), [RestroX financial and tax reports](https://www.restrox.com/help/finance-and-reports/generating-financial-and-tax-reports)

### 17. Business reporting and owner dashboard

**RestroX features.** Live reporting, sales and purchase breakdowns, top dishes, staff, service and branch performance, and exports and branch comparisons at higher tiers.

**Cafe Pos.** Report gross items, discounts, returns, net sales, taxes, collections, outstanding balances, and settlements separately. Add average ticket, sales by channel and hour, prep duration, waste, ingredient costs, stock valuation, drawer variance, and outlet comparisons. Filter by outlet, business day, service, product, or staff where permitted. Use common metric definitions between dashboard and exports, and drill down to transactions.

[RestroX sales reports](https://www.restrox.com/feature/sales-reports), [Finance dashboard](https://www.restrox.com/help/finance-and-reports/viewing-the-finance-dashboard)

### 18. CRM, loyalty, messaging, and notifications

**RestroX features.** Customer profiles, order history, OTP login, rewards, points, stamp programs, digital card, optional points as a tender, expiry, customer portal visibility, automated and bulk SMS, SMS credits, delivery logs, and notification preferences.

**Cafe Pos.** Earn and redeem using a separate loyalty ledger. Record the rule and conversion rate used, and reverse earned or redeemed amounts in proportion to the eligible refund. Support stamp thresholds and expiry as configured. Distinguish transaction receipts from promotional messaging. Queue SMS and email, capture delivery status, and send outlet-scoped alerts for new requests, low stock and printing issues.

[RestroX loyalty](https://www.restrox.com/feature/loyalty), [Service, messaging and notification guides](https://www.restrox.com/help/service-management), [Mobile release history](https://apps.apple.com/np/app/restrox-restaurant-software/id1611549881)

### 19. Nepal tax configuration and fiscal integration

**RestroX features.** Invoice legal fields, tax number, logo, layout and font, configurable tax rules, and a Nepal e-billing offering. The public Nepal registry identifies the registered RestroX V2 entry.

**Cafe Pos.** Configure legal issuer, registration, document type, effective tax rules, fiscal periods, document numbers, snapshot data, and permitted corrections. Implement a dedicated CBMS adapter where applicable. Store submission references, results and exceptions, and reconcile source invoices to fiscal records. Confirm the taxpayer's current requirements, approved offline process and issuance timing, and applicable software or outlet authorization before enabling regulated e-billing.

[RestroX Nepal e-billing terms](https://www.restrox.com/np/terms-and-conditions), [IRD electronic invoice notice](https://ird.gov.np/content/13488/cbms-notice-01-04/), [IRD CBMS API documentation](https://ird.gov.np/public/pdf/976029276.pdf)

### 20. Multi-outlet, franchise, plans, and branding

**RestroX features.** Multi-outlet access and inventory, consolidated reports, custom branding and domain, usage limits, plan and renewals, branded apps and site, API and webhooks, and enterprise franchise management.

**Cafe Pos.** Share a central catalog and allow outlet overrides for price, routing and service availability. Give owners broad scoped reporting and staff only their approved outlets. Separate stock, devices, drawers and legal issuers where required. For a commercial SaaS edition, add subscription entitlements, plans, onboarding, usage measurement and renewal handling. Corporate reporting and franchise access can build on existing tenant and organization boundaries.

[RestroX Nepal plans](https://www.restrox.com/np/pricing), [Plan comparison](https://www.restrox.com/np/help/restaurant-settings/what-is-the-difference-between-basic-premium-platinum-and-enterprise)

### 21. Settings, migration, audit, and optional extensions

**RestroX features.** Activity log, organization notifications, trash and restoration, migrated records, payment and delivery settings, maintenance indication, published updates, and historic HR and Shop navigation. The public Nepal site also lists Refer & Earn.

**Cafe Pos.** Provide data import previews, row validation, source references and migration totals, archive and restore for eligible records, settings history, diagnostics and status notices, a release-notes view, backed-up exports, and documented retention. Keep provider credentials and integrations separately permissioned. Treat payroll, attendance, branded storefronts, and vendor referral systems as extensions with their own scope.

[RestroX restaurant settings](https://www.restrox.com/help/restaurant-settings), [Historical RestroX handbook](https://web.restrox.co/static/media/GetStartedRestroX.83b33e04ed7bc9cebad6.pdf), [RestroX Nepal](https://www.restrox.com/np)


## Roles and permissions

### RestroX role evidence

The current role guide lists **Admin, Billing, Kitchen, Server, and SuperAdmin** as default roles. A historical handbook also lists **Manager and Member**, giving seven defaults in that version. Current guidance shows custom roles with a name, color, and individual permission toggles. Published examples include view dashboard, view and edit tables and spaces, and view and edit website settings. A staff position and an access role are separate fields. Per-role grants and plan-specific permissions require account verification. [Current role guide](https://www.restrox.com/in/help/restaurant-settings/configuring-user-roles-and-permissions), [Historical staff guide](https://web.restrox.co/static/media/GetStartedRestroX.83b33e04ed7bc9cebad6.pdf), [Staff invitation guide](https://www.restrox.com/help/getting-started/how-to-invite-staff-to-your-restaurant)

### Cafe Pos role presets

Cafe Pos defines **11 default presets**, comprising **nine staff roles, one guest or customer role, and one non-human device or integration role**. The [role dashboard map](docs/build-plan-and-role-dashboards.md) specifies the frontend landing screens and outlet scope for all presets.

| Role | Primary responsibility | Scope and approval boundaries |
| --- | --- | --- |
| **Owner or Super Admin** | Manage business, outlets, access model, settings, owners, legal configuration, and reports. | Assigned business and all granted outlets. Require recent authentication for ownership, sensitive integrations, and recovery changes. |
| **Outlet Admin** | Configure assigned outlet's catalog, channels, registers, printers, and people. | Limited to granted outlets and delegated permissions. Ownership and business-wide credentials have separate grants. |
| **Shift Manager** | Open or close supervised shifts, resolve shortages and incident queues, approve voids and refunds within assigned limits. | Assigned outlet and configurable approval limits. Approval identity is recorded separately from the requesting operator. |
| **Billing or Cashier** | Create sales, open assigned drawer, collect tenders, close bills, print receipts, and submit the drawer count. | Assigned outlets and authorized registers. Discounts, refund requests and manual payment confirmations follow individual grants and limits. |
| **Server** | Open tables, record guests and rounds, send kitchen tickets, move authorized orders, and mark dishes served. | Assigned outlets or sections. Settlement and printed invoice actions are separately granted. |
| **Kitchen or Barista** | See assigned station tickets, start and complete preparation, acknowledge changes, report waste. | Assigned station and outlet, with minimum guest and contact data. |
| **Expeditor** | See all prep stations for orders they coordinate, assemble the order, and mark it handed over. | Assigned outlet. Can request an authorized reprint and track handoff. |
| **Stock Clerk** | Maintain stock records, request purchases, receive goods, count and transfer stock, record wastage. | Assigned stock locations. Large adjustments and purchase approval are delegated separately. |
| **Finance** | Manage journals, balances, supplier bills, refunds, reports, daybook and settlement reconciliation. | Assigned business or outlets. Payment initiation, approval, and reconciliation may be assigned to different people. |
| **Guest or Customer** | Browse authorized menus, submit their own order, pay, and view their own status or loyalty balance. | Scoped to their account, guest session or order token. |
| **Device or Integration** | Receive station events, deliver signed print jobs, or submit verified partner events. | Narrow service identity for specific outlet, device, or adapter. Assigned permissions are separate from staff presets. |

### Permission matrix

**Y** means enabled in the proposed preset within its scope. **A** means allowed by delegated approval, assigned limit, or explicit grant. **R** means request or read within the assigned work. **—** means the preset has no grant.

| Action | Owner | Outlet Admin | Shift Manager | Cashier | Server | Kitchen or Expo | Stock | Finance |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Manage business and transfer ownership | Y | — | — | — | — | — | — | — |
| Configure outlet devices, tables and services | Y | Y | A | — | — | — | — | — |
| Invite staff and grant approved roles | Y | A | A | — | — | — | — | — |
| Publish menu or change price | Y | Y | A | — | — | — | — | — |
| Mark item temporarily sold out | Y | Y | Y | A | A | A | A | — |
| Open an order and send to prep | Y | A | Y | Y | Y | — | — | — |
| Advance station prep and handoff | Y | A | Y | A | A | Y | — | — |
| Void an already-sent item | Y | A | A | R | R | R | — | — |
| Take payment and issue invoice | Y | A | Y | Y | A | — | — | A |
| Refund, write off, or approve high discount | A | A | A | R | — | — | — | A |
| Open and submit a drawer session | Y | A | Y | Y | — | — | — | A |
| Approve drawer variance or reopen a close | Y | A | A | R | — | — | — | A |
| Receive and count stock | Y | A | A | — | — | R | Y | R |
| Approve PO, large stock adjustment or transfer discrepancy | A | A | A | — | — | R | R | A |
| View and export finance and reporting | Y | A | A | R | — | — | R | Y |
| Edit fiscal or payment gateway configuration | A | A | — | — | — | — | — | A |
| Maintain own customer account or guest order | Separate guest permissions apply | — | — | — | — | — | — | — |

Implement grants as actions such as `order.send`, `order.void.request`, `order.void.approve`, `payment.capture`, `finance.writeoff.approve`, `invoice.reprint`, `stock.adjust`, and `reports.finance.export`. Evaluate the permission, tenant, outlet or station, resource state, and the actor's allowed limits on every write. Protect provider callbacks with verified identity and a narrow adapter permission. Audit access changes, financial decisions, discounts, print copies, and successful or failed fiscal submissions. Derive the visible controls from the same policy.

## Working models and staff procedures

### Opening and configuration

1. Owner or admin verifies the legal issuer, receipts, outlet local time, channel schedule, station assignments, and tender settings. Publish menu and check that every preparation item resolves a destination.
2. Cashier signs in, chooses their register, counts the float, and opens a drawer session. Shift manager checks handover items from the previous shift.
3. Espresso and kitchen open their queues. Test the ticket printers and cashier printer or check the documented KDS fallback. Confirm the last service menu and update sold-out items.

### Counter sale and station split

1. Cashier selects takeaway and rings **two oat lattes, one with an extra shot, and one sandwich**. Cafe Pos validates choices and quotes NPR 970 before a manager-approved NPR 70 discount. Example figures omit taxes and charges.
2. Customer pays **NPR 400 cash and NPR 500 QR**. Cashier receives NPR 500 cash and gives NPR 100 change. The drawer increases by NPR 400. QR remains pending until matched provider confirmation.
3. The configured pay-first workflow releases the order once covered. Issue an invoice at the configured point and send two tickets sharing pickup code **A042**. The bar sees the two drinks and the correct extra shot. The kitchen sees the sandwich.
4. If each latte uses 18 g of beans and 200 mL of oat milk, and the extra shot uses 9 g of beans, post **45 g of beans**, **400 mL of oat milk**, two cups, two lids, and the sandwich recipe or finished unit. Post consumption on the selected prep or assembly event using stable source references.
5. Staff place items in the pickup area when ready. Mark handoff once all required items are assembled. The sale figure is NPR 900, with NPR 400 cash and NPR 500 digital collected.

### Dine-in and split checkout

1. Open a table session with guest count and server. Send food and drinks in rounds. Each round creates prep events for the newly sent quantities.
2. Move tables by updating session assignments. Merge only according to the table policy and retain active order and ticket references. When transferring items to another open order, keep the original preparation and payment lineage.
3. Guests owe NPR 1,200. Guest A pays NPR 450 for a selected allocation. Their payment remains recorded and the table shows **NPR 750 due**. Another guest can pay the balance using multiple tenders. Clear the table according to the outlet workflow after service and applicable payment or authorized credit conditions.

### Guest QR order

1. Scanning a table QR opens the current menu and scoped ordering session. At submit, verify that the outlet and channel are open, the token is valid, and the menu revision and availability still support the order.
2. For staff review, place it in the incoming queue. The operator accepts or rejects it with a guest-readable status. Automatic acceptance follows the configured capacity and payment policy.
3. Acceptance attaches the order to the appropriate visit and uses the common dispatch service. The guest can view their own order progress without receiving internal station or finance data.

### Scheduled pickup and delivery

1. Confirm the selected time slot or delivery location, promised window, and fee. Accept the order and schedule when preparation should begin.
2. At packing, verify ready items and packaging. Mark ready for pickup or dispatch to the assigned rider. Record failed handoff and any redelivery or refund decision.
3. For unpaid delivery, store who collects and when the balance is due. Record the later payment and settlement against the specific invoice or order group. Avoid counting a cash collection again when the rider pays it into the outlet.

### Cancellation and refund

1. Check sale, payment, and prep state. Select an item, quantity, reason, and approval as required.
2. Before prep, cancel the outstanding station quantity and release its reservation. After prep, notify the station and record whether the item was served, can be reused under outlet policy, or was wasted.
3. If the invoice already exists, record the applicable financial correction. If payment was confirmed, create the eligible refund and track the result. Apply loyalty and stock effects separately and link each to the source.
4. A repeated click or provider callback returns the existing result. The original invoice, payment, ticket, and stock events remain traceable.

### Purchase and receive stock

1. Create and approve a purchase order for 24 cartons of milk. At arrival the stock clerk receives 20 and records four outstanding.
2. Post only the 20 received cartons to the location using the specified conversion. Record lot and expiry where relevant. Finance matches the supplier invoice against those receipts and flags a mismatch.
3. Accept the later receipt for four cartons or close the outstanding difference with an approved reason. Reopening or reversing a receipt uses a linked adjustment and respects goods already consumed.

### Produce and transfer bakery stock

1. Central kitchen selects a recipe and posts actual ingredients and finished goods. If a batch yields 36 saleable croissants against 40 planned, capture both figures and any approved process loss.
2. Dispatch 20 croissants to the second outlet. Move them to an in-transit balance.
3. The receiver accepts 18 and records two damaged or missing. Resolve the remainder with a linked discrepancy or waste event and distribute the costs per the selected policy.

### Drawer close and digital settlement

1. Cashier reviews held carts, unsettled payments, and unserved tickets. Enter cash counted by denomination.
2. Example expected cash is **NPR 3,000 opening + 4,400 collected − 300 refunded − 200 paid out − 2,500 moved to the safe = NPR 4,400**. If actual is NPR 4,370, record a **negative NPR 30** variance and have the designated person review it.
3. Digital collections are reconciled separately. A **NPR 500** QR payment settled at **NPR 490** with a **NPR 10** provider fee clears the corresponding receivable. The sale amount is preserved.
4. Close the drawer and outlet business day, generate the report, capture any pending settlement or exception, and assign responsibility for later follow-up.

## Data model and API

### Screen map

| Surface | Screens and main controls |
| --- | --- |
| Cashier and floor | Sign-in and shift, POS catalog and cart, order detail and history, tables and reservations, customer lookup, discounts, checkout, tender, receipt, drawer and close. |
| Bar, kitchen, and expeditor | Station selection, pending and historical KDS, modifiers and notes, changes needing acknowledgement, next-up and overdue, reprint control, packing and handoff. |
| Guest | Outlet and menu, category and product detail, cart, table or delivery details, order status, optional payment, invoice or receipt access, profile and loyalty. |
| Back office | Dashboard, staff and roles, catalog and import, services, spaces and QR, KOT setup, printers and diagnostics, invitations, audit, messaging, outlet settings. |
| Inventory and finance | Stock list and movements, recipes, suppliers, PO and receiving, transfers, batch production, vouchers, daybook, settlements, sales, purchases, reports, exports, and fiscal submissions. |

### Entity relationships

One business contains outlets, memberships, and catalog definitions. An outlet owns its registers, stations, table sessions, local menus, and orders. One order can have many order lines, station tickets, bill groups, invoices, payments, and corrections. Use allocations to link money to specific bills. A stock movement points to the applicable source event such as prep, receipt, batch, waste, or transfer. Outlet and business slugs scope joins, unique constraints, and exports.

| Domain | Suggested tables or aggregates |
| --- | --- |
| Organization and access | `businesses`, `outlets`, `users`, `memberships`, `roles`, `permission_grants`, `staff_invites`, `approval_records`, `registers`, `devices`. |
| Catalog and prices | `products`, `variants`, `modifier_groups`, `modifier_options`, `combo_components`, `catalog_sections`, `menu_sets`, `price_versions`, `availability_overrides`. |
| Service and seating | `channel_settings`, `service_schedules`, `delivery_zones`, `spaces`, `tables`, `reservations`, `table_sessions`, `table_assignments`, `qr_tokens`. |
| Order and preparation | `orders`, `order_items`, `order_item_modifiers`, `order_events`, `stations`, `routing_rules`, `dispatches`, `tickets`, `ticket_lines`, `ticket_events`. |
| Print and fiscal | `printers`, `template_versions`, `print_jobs`, `print_attempts`, `legal_issuers`, `document_sequences`, `fiscal_submissions`. |
| Sales and money | `bill_groups`, `bill_line_allocations`, `invoices`, `invoice_lines`, `payment_attempts`, `payments`, `payment_allocations`, `refunds`, `settlement_batches`, `settlement_entries`, `drawer_sessions`, `cash_movements`, `day_closes`. |
| Inventory | `stock_items`, `units`, `unit_conversions`, `stock_locations`, `stock_lots`, `recipes`, `recipe_components`, `stock_reservations`, `stock_movements`, `stock_counts`, `waste_events`. |
| Purchasing and production | `suppliers`, `purchase_orders`, `purchase_order_lines`, `goods_receipts`, `supplier_bills`, `stock_transfers`, `production_batches`, `batch_inputs`, `batch_outputs`. |
| Accounting and loyalty | `ledger_accounts`, `journals`, `journal_lines`, `accounting_periods`, `customers`, `loyalty_programs`, `loyalty_entries`, `notification_jobs`. |
| Integration and audit | `outbox_events`, `incoming_provider_events`, `webhook_deliveries`, `audit_events`, `import_batches`, `export_jobs`. |

### State transitions and invariants

| Record | Main flow and rule |
| --- | --- |
| Order | Draft → accepted → closed, with supported cancellation from appropriate states. Preparation and settlement are independent. To close, apply the channel's completion and billing conditions. |
| Ticket line | Queued → preparing → ready → handed over. Cancellation is an explicit state change and includes affected quantity. Each item may be dispatched in several quantities. |
| Bill | Open → partially settled → settled or authorized credit. An invoice issuance event snapshots the document. Corrections reference the issued record. |
| Payment attempt | Pending → confirmed, failed, or expired. An uncertain or late result goes to review. Match successful events and amounts to one underlying attempt and allocation. |
| Stock reservation | Held → consumed or released. Post source-specific consumption once. Inventory availability accounts for outstanding reservations and location policy. |
| Print job | Queued → claimed → submitted or failed. Where hardware evidence is available, record confirmed. If submission is ambiguous, classify it as uncertain. |
| Drawer | Open → submitted → closed. Reopening requires a permitted operator, an explanation, and an audit event. |
| Fiscal submission | Pending, acknowledged, rejected, or exception. Apply timing, retry and correction requirements under the approved fiscal configuration. |

Use integer paisa for amounts and exact decimals for measured stock quantities. Store timestamps in UTC plus the outlet's local business date and fiscal period when they matter. Store NPR on each monetary aggregate so rounding and currency validation are explicit. Preserve immutable snapshots for issued documents and sale values. Use database constraints for globally unique ticket slugs, outlet-scoped display ticket numbers, scoped invoice numbering, provider event identity, and stock movements derived from unique source actions. Enforce financial balances and item allocations transactionally. Ledger corrections have linked compensating entries.

### Implementation references

- [Repository architecture](docs/architecture/system-architecture.md) sets the Vite browser, Express API, worker and PostgreSQL boundaries.
- [Frontend design](docs/frontend/feature-architecture.md) covers route layouts, cashier and KDS wireframes, responsiveness and interaction.
- [PostgreSQL design](docs/database/schema.md) defines schema groups, transaction boundaries and migration rules.
- [API guide](docs/api/README.md) and [OpenAPI contract](docs/api/openapi.json) give the routable Express interface.
- [Implementation and operations](docs/delivery-and-testing.md) defines release checks and staff recovery procedures.

## Reliability and operations

### Consistency and failure handling

- **Duplicate order or callback.** Enforce unique command identity and event identity. Update state and build outbox entries in the same transaction. Consumers handle duplicate delivery safely.
- **Concurrent staff edits.** Keep an order revision and use transactional locking or compare-and-swap where the same order, invoice sequence, or stock allocation is contested. Display the latest revision when a cashier attempts a stale edit.
- **Payment timeout.** Put the attempt in a reviewable pending state, query provider status through the official adapter, and show other authorized tender options according to outlet policy. If a late confirmation arrives after settlement by another tender, record an exception and reconcile any overpayment before issuing a refund.
- **Print uncertainty.** Claim jobs for a single authorized workstation. After a definite pre-submission failure, retry under a bounded policy. After ambiguous submission, surface the ticket to staff with job and printer status. Preserve the KDS job and label operator-triggered copies.
- **Network outage.** Allow cached menu and draft work under the outlet's operating policy. Distinguish cached, queued, and server-confirmed state. Restore by stable command keys and resource slugs. Use the outlet's approved fallback for regulated billing, digital tender, and unacknowledged production orders. Record fallback references and reconcile before close.
- **Stock and order recovery.** An unprepared cancellation releases a reservation. A prepared item consumes real stock even if payment is later refunded. Record physical waste, adjustments, and returns once each.
- **Financial recovery.** A failed sale, completed payment, or rejected fiscal submission must be individually reconcilable. Allow an authorized operator to see original records, pending tasks and linked corrections. Queue messages and exports separately from transaction commitment.
- **Access and audit.** Enforce scoped staff, station, and integration permissions server-side. Rotate credentials, redact sensitive output, record privileged access, and document backup retention and restoration. Test operator revocation and tenant boundaries.
- **Management visibility.** Track time from order commit to KDS display, print attempts and failures, pending payments and fiscal exceptions, job backlog, drawer variances, and reconciliation differences.

### Operational reports

Business reporting distinguishes the recognized sale from cash collected and provider deposits. For example, a NPR 900 order paid with NPR 400 cash and NPR 500 QR contributes NPR 900 to net sales in the illustrative sale. If the provider deposits NPR 490 and retains NPR 10 in fees, show that settlement separately. Define whether returns and discounts are included in each report, expose filters for outlet and business date, and retain the transaction drilldown.

## Build sequence and acceptance

| Release | Deliverables | Required demonstration |
| --- | --- | --- |
| 1. Counter and kitchen | Business and role setup, catalog, POS, cash checkout, documents, KOT and BOT, KDS, printer setup, drawer close. | Run 30 realistic menu orders with different modifiers, send food and drinks to separate stations, retry duplicate commands, correct a prepared line, recover an uncertain print, and reconcile the drawer. |
| 2. Table and online service | Table sessions, reservations, QR portal, service schedules, partial and split checkout, digital tender, takeaway, pickup, delivery. | Two devices submit at the same table. The backend validates current pricing and sold-out items. Paid items and unpaid balance remain traceable. A late QR confirmation and a failed delivery are reconciled. |
| 3. Inventory and finance | Recipes, stock ledger, counts and waste, purchase and receipt, batch production, settlements, accounting exports and advanced reports. | Trace one latte to recipe quantities and one purchase to its receipt. Handle short delivery, production yield, transfer discrepancy, purchase return, and provider fee correctly. |
| 4. Multi-outlet and platform | Outlet overrides and reporting, shared catalog, outlet transfers, loyalty and notifications, external adapters, brand and entitlement settings as needed. | Verify outlet access, branch-level and consolidated reports, separate devices, approved transfer, loyalty redemption and reversal, and integration retry behavior. |
| Fiscal go-live for applicable outlets | Approved legal issuer configuration, document types, test expiry and renewal processes where applicable, supported fiscal integration and reviewed outage procedure. | Confirm applicable requirements with the taxpayer and accountant or IRD. Pass document and correction examples, reconcile fiscal submission status, and verify a production rollback or continuity plan. |

### Acceptance scenarios for implementation tickets

1. A repeated dispatch creates one bar ticket and one kitchen ticket for a mixed order.
2. A prepared void changes the bill as allowed, sends a kitchen event, and posts the physical stock outcome exactly once.
3. Two cashiers editing one order produce a visible version conflict and recover without losing the confirmed change.
4. Two guests splitting NPR 1,200 into NPR 450 and NPR 750 receive separately traceable allocations and the table shows the correct remainder.
5. A receipt reprint preserves invoice number and historical figures after a menu price change.
6. A QR callback for the wrong amount is routed to review. Duplicate successful callbacks produce one confirmed payment.
7. A half-second connection drop and a longer outage both recover station state and surface unsent drafts. A machine-offline printer never silently marks a physically uncertain print complete.
8. One outlet user cannot reach another outlet's data using any direct API, list, stream, or export route.
9. Receiving 20 of 24 cartons adds 20 cartons to stock and leaves four open.
10. A prepared refund and a returned unopened retail item create the appropriate, different stock outcomes.
11. A drawer with NPR 4,400 expected and NPR 4,370 counted records a negative NPR 30 variance and approver.
12. A digital settlement for NPR 490 plus NPR 10 fee matches NPR 500 collected and keeps the underlying sale intact.
13. A reopened shift or approved accounting adjustment preserves its original close record and includes audit history.
14. An incorrect fiscal submission is visible with its source invoice and the authorized recovery path.
15. A restore drill reconstructs orders, invoices, payments, tickets, stock, and audit history for a test outlet.

Begin implementation with the counter workflow and its dependencies. The first usable milestone is an order for food and a modified drink that dispatches once to two stations, collects a traceable payment, preserves a valid receipt, and reconciles to a closed shift.
