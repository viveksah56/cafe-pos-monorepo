# Cafe Pos local counter pilot

The working pilot handles counter-service cash sales in NPR. Patan and Thamel each have a seeded register, Espresso bar station, Hot kitchen station, and six menu items. The Patan cashier, barista, expeditor, and shift manager accounts exercise the full counter flow.

## Accounts and screens

Use the local password `password` and open an outlet from [the staff sign-in](http://127.0.0.1:5173/sign-in).

| Account | Screen | Pilot actions |
| --- | --- | --- |
| `cashier@gmail.com` | Patan → **Cash counter** | Open drawer, customize an order, review cash received and change, print a receipt, and submit the closing count. |
| `barista@gmail.com` | Patan → **Preparation board** | See Espresso bar tickets and move them from Queued to Preparing to Ready. |
| `expeditor@gmail.com` | Patan → **Preparation board** | Work the Espresso bar and Hot kitchen queues and hand over ready tickets. |
| `manager@gmail.com` | Patan → **Cash counter** or **Preparation board** | Review a drawer variance, close the drawer, and monitor the assigned outlet's station queues. |
| `admin@gmail.com` or `owner@gmail.com` | Patan or Thamel → **Outlet menu** | Add a menu item, assign its prep station, set variant prices and add-ons, and change its availability. |
| Other role presets | Staff workspace or planned guest/device surface | The [role matrix](build-plan-and-role-dashboards.md) lists all 12 presets and their planned dashboards. |

## Run one order

1. At the cash counter, select **Open drawer** and enter an opening float of NPR 1,000.
2. Add a Large Café Latte with Oat milk and the note “Extra hot”. Add a Grilled Chicken Sandwich. The seeded prices total NPR 660. Enter NPR 1,000 cash received and verify NPR 340 change before confirming.
3. Keep the receipt number. Select **Print receipt** to open the browser print dialog, or use **View last receipt** while the counter page remains open. The backend can retrieve the same receipt by slug.
4. At **Preparation board**, start the latte ticket and mark it ready in Espresso bar. Repeat for the sandwich in Hot kitchen. The expeditor can hand over each ready ticket. The order reaches handed-over status after both tickets finish.
5. Close the drawer. With no other sales, expected cash is NPR 1,660. If the physical count differs, enter the count and a reason. A cashier's discrepancy goes to review, and the drawer stops taking sales. The shift manager opens the same register, checks the count and reason, and confirms close.

## How the pilot works

- **Web** uses Vite, React Router, shadcn Base UI, Axios, and TanStack Query. It keeps the menu and register scoped to the signed-in staff member and outlet. The station board refreshes every three seconds and shows only station-permitted tickets. The outlet directory uses TanStack Table.
- **Express** uses the existing staff session cookie and checks the outlet, required permissions, and station grants. Mutations require the allowed origin, a session CSRF token, and an `Idempotency-Key`. All business resources and relations use unique slugs.
- **Prisma and PostgreSQL** recalculate prices from current menu data using integer paisa. One transaction records the order, item snapshots, one ticket per station, the cash receipt, the updated drawer version, and the command result. A regular variant uses the base price. A selected variant substitutes its price. Add-ons increase the price per unit.
- **Retries** use the same command key and request body after an interrupted checkout. The web client keeps the pending attempt in the current tab's session storage so the cashier can retry after reloading. A stale price rejects the sale and prompts the cashier to remove and re-add affected items. A stale drawer or ticket version prompts staff to refresh before retrying.
- **Cash reconciliation** compares the physical count against opening float plus confirmed cash sales and net cash movements. Change is the cash received minus the sale total. The receipt is a local cash document. Fiscal preparation and PDF export are available separately. Automated printer dispatch remains planned. [Cash movements and refunds](local-operations.md#counter-takeaway-and-refund) are available in the expanded workspace.

## API routes

Routes below are relative to `/api/v2/outlets/{outletSlug}`. JSON responses use the standard `data`, `status`, and `meta` envelope. The [OpenAPI contract](api/openapi.json) defines input and response schemas.

| Endpoint | Behavior |
| --- | --- |
| `GET /counter/menu` | List currently available items and options. Availability managers can include sold-out items. |
| `POST /counter/menu` | Create an item with a station, category, price, and optional variants and add-ons. |
| `PATCH /counter/menu/{productSlug}` | Toggle availability for the item's outlet. |
| `GET /counter/registers` | List registers with their open or review drawer and current balance. |
| `POST /counter/registers/{registerSlug}/open` | Start a cash drawer with an opening float. |
| `POST /counter/drawers/{drawerSlug}/close` | Submit a versioned physical cash count or approve a reviewed close. |
| `POST /counter/sales` | Record the cash sale, route preparation tickets, and return the receipt. |
| `GET /counter/receipts/{receiptSlug}` | Retrieve the saved cash receipt. |
| `GET /prep/stations` | List visible preparation stations for the outlet. |
| `GET /prep/stations/{stationSlug}/tickets` | List up to 200 active tickets in station queue order. |
| `POST /prep/tickets/{ticketSlug}/advance` | Apply a versioned `start`, `mark_ready`, or `handoff` action. |

The backend's `npm run test:counter` suite uses an empty migrated local `cafe_pos_auth_test_<number>` database via `AUTH_TEST_DATABASE_URL`. It exercises duplicate checkout retries, stale state, outlet and station scope, saved receipts, ticket handoff, and drawer variance review.

## Expanded local operations

The [local operations guide](local-operations.md) covers takeaway, held carts, cash movements and full refunds, dining and guest QR, inventory, purchasing, transfers, and equipment. It also lists the remaining gaps. This guide focuses on the original counter workflow.
