# Cafe POS

Cafe POS is a point-of-sale and operations system for cafés and restaurants with one or more outlets. Staff can take orders, collect payments, and coordinate preparation. Managers can reconcile drawers, track inventory and purchasing, and review activity across the outlets they manage. The web and mobile apps use the same API and role permissions.

## Features

- **Counter and dining.** Sell for dine-in or takeaway, manage tables and reservations, accept guest orders through table QR codes, and schedule pickup or delivery.
- **Kitchen and fulfillment.** Route items to preparation stations, track ticket status, and hand off finished orders.
- **Billing and finance.** Open and reconcile cash drawers, split bills, issue receipts, record refunds, and review sales and settlement reports. Electronic checkout requires configured merchant accounts.
- **Inventory and purchasing.** Track ingredient and recipe usage, purchase from suppliers, receive partial deliveries, and transfer stock between outlets.
- **Staff and business administration.** Manage staff invitations, custom roles, outlet access, devices, account security, and audit events.

## Repository layout

| Folder | Stack | Purpose |
| --- | --- | --- |
| [backend](backend/README.md) | Node.js, Express 5, TypeScript, Prisma 7, PostgreSQL | Staff sessions, role and outlet authorization, menu, cash checkout, receipts, drawer reconciliation, table QR, scheduled fulfillment, station tickets, inventory, partial receiving, billing, and outlet reports. |
| [frontend](frontend/README.md) | Vite, React, TypeScript, shadcn/ui, Tailwind CSS 4, Axios, TanStack Query and Table | Staff and outlet workspace, cash counter, printable receipts, dining floor, preparation, scheduled fulfillment, inventory, purchasing, transfers, equipment, billing, and finance. |
| [app](app/README.md) | Flutter, Dart and HTTP | Staff sign-in, outlet directory, account security, and role-scoped outlets, counter, dining, preparation, scheduled fulfillment, inventory, purchasing, billing, and finance for Android and iOS. |
| [docs](docs/README.md) | Markdown and OpenAPI | Product documentation, API contracts, deployment, and operating procedures. |

## Run locally

Install PostgreSQL 18 and Node.js 24. Create `cafe_pos_db` and configure `backend/.env` before running the commands below. [Backend setup](backend/README.md#setup)

```bash
cd backend
npm ci
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Open a second terminal.

```bash
cd frontend
npm ci
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173) and sign in with `admin@gmail.com` and `password` for the local demo. See the [seeded role accounts](backend/README.md#local-role-accounts) for all staff logins and their outlet access.

Use Flutter 3.50 with an Android emulator or iOS simulator to run the mobile app. [Mobile setup](app/README.md#run-locally)

The [Docker Compose guide](docs/deployment/docker.md) covers the isolated local container stack.

## Architecture and scope

PostgreSQL enforces the global slug registry, owner-table relationships, and immutable resource slugs. App-facing resource keys use slugs. The web client reaches Express through Vite's same-origin proxy. The mobile connection screen calls the readiness endpoint directly.

The [payments and billing guide](docs/billing.md) covers split bills, tender verification, refunds, settlements, and fiscal setup. The [local operations guide](docs/local-operations.md) lists delivered role screens, cashier and dining procedures, and remaining production work. The [counter pilot guide](docs/counter-pilot.md) covers the first cash sale. The [product specification](docs/README.md) and [phase plan](docs/build-plan-and-role-dashboards.md) cover the full roadmap. [OpenAPI](docs/api/openapi.json) marks delivered endpoints with `x-foundation`, `x-counter-pilot`, `x-local-operations`, or `x-billing`.

See the [file trees and refactoring inventory](docs/structure/README.md) and the [verified checks](docs/refactoring/validation-results.md).
