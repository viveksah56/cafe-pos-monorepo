# Cafe Pos

Cafe Pos has three independently installable codebases. The local application includes staff access and working local café operations. Each package has its own dependency manifest, lockfile, and runtime settings.

| Folder | Stack | Working flow |
| --- | --- | --- |
| [backend](backend/README.md) | Node.js, Express 5, TypeScript, Prisma 7, PostgreSQL | Staff sessions, role and outlet authorization, menu, cash checkout, receipts, drawer reconciliation, table QR, scheduled fulfillment, station tickets, inventory, partial receiving, billing, and outlet reports. |
| [frontend](frontend/README.md) | Vite, React, TypeScript, shadcn/ui, Tailwind CSS 4, Axios, TanStack Query and Table | Staff and outlet workspace, cash counter, printable receipts, dining floor, preparation, scheduled fulfillment, inventory, purchasing, transfers, equipment, billing, and finance. |
| [app](app/README.md) | Flutter, Dart and HTTP | Staff sign-in, outlet directory, account security, and role-scoped outlets, counter, dining, preparation, scheduled fulfillment, inventory, purchasing, billing, and finance for Android and iOS. |

## Run locally

Start with PostgreSQL 18 and a Node.js version that meets the package engine. The backend connects to local `cafe_pos_db` using `backend/.env`. See [backend setup](backend/README.md) for creating the local PostgreSQL role and database on another machine.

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

To run the mobile project, install or select Flutter 3.50 and follow the [mobile setup](app/README.md).

The [Docker Compose guide](docs/deployment/docker.md) covers the isolated local container stack.

## Architecture and scope

PostgreSQL enforces the global slug registry, owner-table relationships, and immutable resource slugs. App-facing resource keys use slugs. The web client reaches Express through Vite's same-origin proxy. The mobile connection screen calls the readiness endpoint directly.

The [payments and billing guide](docs/billing.md) covers split bills, tender verification, refunds, settlements, and fiscal setup. The [local operations guide](docs/local-operations.md) lists delivered role screens, cashier and dining procedures, and remaining production work. The [counter pilot guide](docs/counter-pilot.md) covers the first cash sale. The [product specification](docs/README.md) and [phase plan](docs/build-plan-and-role-dashboards.md) cover the full roadmap. [OpenAPI](docs/api/openapi.json) marks delivered endpoints with `x-foundation`, `x-counter-pilot`, `x-local-operations`, or `x-billing`.

See the [file trees and refactoring inventory](docs/structure/README.md) and the [verified checks](docs/refactoring/validation-results.md).
