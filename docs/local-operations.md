# Cafe Pos local operations

Cafe Pos runs a local café with cash sales, table service, preparation, and stock operations. Patan and Thamel each have a register, two prep stations, three tables, a demo menu, and coffee-bean stock. The demo seed preserves staff passwords and existing operating records.

Use the local demo password `password` with the staff accounts below. Select **Outlets**, open **Patan**, and choose the screen for your role. Owners, outlet admins, and finance staff can also open Thamel.

| Role | Demo email | Working screens and actions |
| --- | --- | --- |
| Platform admin | `platform@gmail.com` | Platform overview, business status, and platform audit where granted. |
| Owner | `owner@gmail.com` | All outlet workspaces, refunds, recipes, suppliers, purchase approval, stock transfers, device enrollment, scheduled fulfillment, and sales export. |
| Outlet admin | `admin@gmail.com` | Outlet menu, tables and reservations, equipment, and outlet sales reports. |
| Shift manager | `manager@gmail.com` | Drawer review, full cash refund, reservations, guest requests, queued round void, handoff monitoring, and purchase approval. |
| Cashier | `cashier@gmail.com` | Counter and takeaway, holds, scheduled bookings and dispatch, drawer movements, receipts, and cash payment for table rounds. |
| Server | `server@gmail.com` | Seat and move parties, add table rounds, review guest requests, show table QR, and release settled tables. |
| Kitchen or barista | `barista@gmail.com` | Assigned Espresso bar, start and ready actions, and browser prep slips. |
| Expeditor | `expeditor@gmail.com` | Both demo stations, preparation board, grouped handoff, and completion of paid scheduled orders. |
| Stock clerk | `stock@gmail.com` | Counts, goods receipts and waste, purchase drafts and receiving, and permitted shipment actions. |
| Finance | `finance@gmail.com` | Receipts, drawer history, purchasing read access, daily cash sales, outlet comparison, and CSV export. |
| Guest | Table QR or order tracking link | Browse the seated table’s current menu, order, and check whether staff accepted and handed over the order. |
| Device or integration | One-time device enrollment code | Exchange the code for an outlet-scoped bearer credential. Staff can view status and revoke access from Equipment. |

## Operating procedures

### Staff access

Owners and outlet admins can review staff and roles. Open **Staff access → Invite staff**, select a role and outlet, and provide station slugs for station staff. Share the generated one-use link or code privately. The invitee chooses their own password. Inactive memberships can be reactivated by an authorized manager. Suspension ends existing sessions. Owners can issue a 30-minute password reset link or code for an active staff member.

Open **Staff access** to compare actual grants in the role matrix. Owners can create a custom role from scratch or copy a preset, then select permissions in the editor. Editing a custom role updates its grants for every staff member assigned to it. If someone edits the same role while the dialog is open, refresh the list and reopen the editor.

### Counter, takeaway, and refund

1. Open the drawer and enter physical opening cash. Add the items, select **Counter** or **Takeaway**, and enter the cash received. Use **Hold order** to save an unfinished cart by name. Recall it in the same staff account and outlet. A recall uses current menu prices. Success resolves the hold in the same transaction as checkout.
2. After checkout, print the receipt with the browser dialog or retrieve it later in **Receipts and drawers**. Search by the receipt number.
3. Use **Cash in or out** for cash added to or withdrawn from the drawer outside a sale. Each entry records a reason and actor.
4. A supervisor records a full cash refund against the original receipt using a current open drawer in the same outlet. The receipt remains visible with refunded status. A refund preserves the historical sale and records a negative drawer entry. It does not return prepared ingredients to available stock.
5. At close, compare the physical count against opening cash plus cash sales and net movements. A cashier’s variance requires a reason and a supervisor’s review.

Open **Daybook and drawer** to reconcile collections for the outlet’s current business date. Confirmed amounts, pending payments, and refunds appear by method. Net collections deduct recorded refunds from confirmed payments. The cash movement ledger and physical count show the selected register’s latest drawer, including its date and the final variance after close. Enter total cash directly or count by denomination inside **Close drawer**.

### Audit and fiscal review

Open **Audit log** to filter events by outcome, actor, or search, then select **Inspect** for the permission, target, and request reference recorded on an event. Authorized staff can open **Fiscal documents** to inspect CBMS status, response code, and the recorded tax breakdown. A document marked **Needs review** requires a fiscal operator to check the recorded response and source receipt.

### Table service and QR

1. A server seats the party or selects an upcoming reservation. An outlet admin or shift manager can book a time window. The system checks capacity and overlapping reservations.
2. Add a round from an occupied table and send it to preparation. Staff can also generate **Menu QR** for the seated party. The guest reviews the cart, submits a request, and opens an order tracking page. A server or shift manager accepts or declines the request.
3. The cashier opens **Dining floor**, selects **Take cash** for the round, and records payment into an open drawer. Rounds settle individually. A supervisor can void an unpaid round while all its tickets are queued. This returns ingredients reserved by that round.
4. The server can move the party and its unpaid rounds to an available table with sufficient seats. Once all rounds are paid or voided, release the table. Moving or releasing a table ends its menu link and declines unresolved guest requests.
5. Each station has its own queue. The expeditor opens **Handoff** to see an entire order once all required stations are ready. Prep slips can be opened and printed from the station board.

Guest links use the web app’s current origin. The default `127.0.0.1` origin works on this machine. A separate phone needs a reachable HTTPS origin that serves the app and proxies `/api` to Express. Set the same browser origin in `backend/.env` as `PUBLIC_ORIGIN`. Guest menu and tracking links put the token in the URL fragment and the app sends it in an authorization header. Setup also requires the existing `AUTH_TOKEN_SECRET` for scoped link issuance.

### Inventory, purchasing, and transfers

1. The owner adds ingredients and sets thresholds. Choose the smallest unit used in the café, such as grams, millilitres, or each. Recipes reserve an integer quantity per product unit. A successful sale or sent round deducts linked ingredients and records the movement against its station ticket. The order is rejected if a configured ingredient would go below zero.
2. Use **Inventory** to record the physical count, incoming goods, or waste. Each stock item shows its latest movement history. Reopen the adjustment if another operator changed the stock while the form was open.
3. The owner adds a supplier. The stock clerk creates a purchase with quantities and unit costs. The owner or shift manager approves it, and the stock clerk enters the quantity delivered for each item. The purchase stays approved while any item is outstanding. Each receipt adjusts stock and records a movement in the same transaction. Reopen the purchase after a concurrent update to see the latest outstanding quantities.
4. An operator assigned to both outlets can create a transfer between matching ingredients and units. The source operator dispatches it and the destination operator receives it. In-transit units are removed from the origin and become available at the destination after receipt.

### Scheduled pickup and delivery

1. Add the items at the **Cash counter** and select **Schedule pickup or delivery**. Enter the customer's contact and a future time in the device's time zone. Enter an address for delivery.
2. Open **Scheduled orders** when preparation should begin. Select **Send to preparation** to create the order, station tickets, and stock movements. If the menu or price changed, confirm the new quote with the customer and replace the booking. A supervisor can cancel while it is still scheduled.
3. Open the order's **Billing** screen, record the tenders, and issue its receipts. Staff use **Handoff** after preparation. Once both billing and handoff are complete, an expeditor or supervisor can select **Complete fulfillment**. Recent history includes completed and cancelled bookings.

### Sales and recovery

Run **Sales reports** for the outlet’s business dates. The net amount equals cash sales less cash refunds. CSV exports show integer paisa. The sale is reported on the date of its payment drawer, and a later refund appears on the date it leaves its own drawer. **Outlet summary** compares those dates across assigned outlets. It shows issued receipt value, confirmed cash and electronic collections, refunds, net collections, and net recorded deposits. Deposits follow settlement dates. Export requires the reports export grant.

For a local backup drill, create a protected PostgreSQL custom-format dump and restore it to a separate test database. A verified local drill restored two outlets, six dining tables, and the six applied Prisma migrations. The development instance still needs deployment, scheduled backups, monitoring, and real device tests before live use.

## API and code map

Staff routes below use the prefix `/api/v2/outlets/{outletSlug}`. Cookie authentication and outlet permissions apply. Writes require an allowed origin, `X-CSRF-Token`, and `Idempotency-Key`. See the [OpenAPI contract](api/openapi.json) for request bodies and responses.

| Module | Delivered endpoints |
| --- | --- |
| Scheduled fulfillment | `GET/POST /fulfillment/scheduled`, `POST /fulfillment/scheduled/{scheduledSlug}/advance`. |
| Consolidated reports | `GET /api/v2/reports/outlet-summary?from=YYYY-MM-DD&to=YYYY-MM-DD`. Add `export=csv` for CSV. |
| Holds | `GET/POST /counter/holds`, `POST /counter/holds/{heldOrderSlug}/discard`. |
| Cash and history | `GET /counter/receipts` with `q` and pagination, `GET /counter/drawers`, `POST /counter/drawers/{drawerSlug}/movements`, `POST /counter/receipts/{receiptSlug}/refund`, `GET /reports/sales`. |
| Dining floor | `GET/POST /floor/tables`, `POST /floor/tables/{tableSlug}/seat`, `/release`, `/move`, `/orders`. Pay and void via `POST /floor/orders/{orderSlug}/pay` and `/void`. |
| Reservations | `GET/POST /floor/reservations`, `POST /floor/reservations/{reservationSlug}/cancel`. |
| Guest review | `POST /floor/tables/{tableSlug}/menu-link`, `GET /floor/guest-orders`, `POST /floor/guest-orders/{guestOrderSlug}/resolve`. |
| Public guest | `GET /api/v2/guest/table/menu`, `POST /api/v2/guest/table/orders`, `GET /api/v2/guest/table/tracking`. Uses a scoped bearer token. |
| Inventory | `GET/POST /inventory/items`, `GET/POST /inventory/items/{stockSlug}/movements`, `GET /inventory/recipes`, `PUT /inventory/recipes/{productSlug}`. |
| Purchasing and transfers | `GET/POST /purchasing/suppliers`, `GET/POST /purchasing/orders`, `POST /purchasing/orders/{purchaseSlug}/advance`, `GET/POST /inventory/transfers`, `POST /inventory/transfers/{transferSlug}/advance`. |
| Equipment and handoff | `GET/POST /equipment/registers`, `PATCH /equipment/registers/{registerSlug}`, `POST /equipment/stations`, `PATCH /equipment/stations/{stationSlug}`, `GET /equipment/devices`, `GET /prep/expo`, `POST /prep/expo/{orderSlug}/handoff`. |

Express routes live under [backend domain modules](../backend/src/modules/). Each persisted model has its own [Prisma schema file](../backend/prisma/models/). The React workspaces use shadcn Base UI, TanStack Table, Axios and TanStack Query. The browser generates table codes with [qrcode.react](https://github.com/zpao/qrcode.react). The [Flutter app](../app/README.md) uses the same role-scoped API for operating screens.

## Expanded billing

Use the [billing guide](billing.md) for supervisor discounts and charges, item-level split bills, mixed tenders, partial refunds, settlements, and fiscal records.

## Work still pending

- Direct card-terminal processing, live merchant eSewa and Khalti checks, Fonepay and Stripe adapters, approved CBMS validation, and house credit accounts.
- Customer profiles, loyalty, self-service pickup and delivery, courier integration, and customer notifications.
- Supplier bills and payables, batch production, recipe costing, and posting to a general ledger.
- Automatic thermal printing with routing and templates, physical device rollout, and verification on café hardware.
- Durable offline checkout, real-time push, scheduled backups, production deployment, and monitoring.
