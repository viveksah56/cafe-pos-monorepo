# Cafe POS Backend

The Express API serves the Cafe POS web and mobile clients. It uses TypeScript, Prisma 7, and PostgreSQL 18. The development server listens on port 3001.

## Features

- Staff sessions, multifactor authentication, custom permissions, and outlet-scoped access.
- Catalog, registers, orders, guest QR ordering, preparation tickets, and scheduled fulfillment.
- Bills, tenders, receipts, refunds, payment verification, and settlement reporting.
- Inventory, recipes, supplier purchasing, stock transfers, and operational reporting.
- Business administration, device enrollment, subscription management, and audit events.

## Setup

Use Node.js 24, a local PostgreSQL login role, and a dedicated development database. On a new machine, run these using your local PostgreSQL administrator.

```bash
createuser --pwprompt cafepos
createdb --owner=cafepos cafe_pos_db
```

From `backend/`, copy `.env.example` to `.env` and configure these local settings. Replace `LOCAL_DB_PASSWORD` with the PostgreSQL role password you chose, URL-encoded if needed. The demo seed runs against local `cafe_pos_db` in development mode.

```dotenv
DATABASE_URL=postgresql://cafepos:LOCAL_DB_PASSWORD@127.0.0.1:5432/cafe_pos_db
HOST=127.0.0.1
PORT=3001
PUBLIC_ORIGIN=http://127.0.0.1:5173
NODE_ENV=development
DEMO_PASSWORD=password
```

```bash
npm ci
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

## Local role accounts

Staff accounts use the password `password` with the local demo settings above. The seed keeps existing users and passwords when rerun.

| Role | Local email | Staff outlet access |
| --- | --- | --- |
| Platform Admin | `platform@gmail.com` | Platform workspace |
| Owner | `owner@gmail.com` | All business outlets |
| Outlet Admin | `admin@gmail.com` | Patan and Thamel |
| Shift Manager | `manager@gmail.com` | Patan |
| Cashier | `cashier@gmail.com` | Patan |
| Server | `server@gmail.com` | Patan |
| Kitchen or Barista | `barista@gmail.com` | Patan |
| Expeditor | `expeditor@gmail.com` | Patan |
| Stock Clerk | `stock@gmail.com` | Patan |
| Finance | `finance@gmail.com` | Patan and Thamel |
| Guest or Customer | `customer@gmail.com` | Staff sign-in unavailable |
| Device or Integration | `device@gmail.com` | Staff sign-in unavailable |

## Implemented endpoints

The current API contract uses `/api/v2`. Paths in the table are relative to that prefix.

| Method and path | Behavior |
| --- | --- |
| `GET /health/live` | Reports Express liveness. |
| `GET /health/ready` | Checks the Prisma connection to PostgreSQL. |
| `POST /auth/login` | Accepts `identifier` and `password`, then issues the staff session cookie. Uses an allowed `Origin` and rate limiting. |
| `GET /auth/session` | Validates the staff session and returns role, allowed outlet slugs, and CSRF token. |
| `POST /auth/logout` | Uses the allowed origin and CSRF token, then revokes the session. |
| `POST /auth/logout-all` | Revokes every session for the signed-in account. |
| `POST /auth/password/change` | Verifies the current password, changes it, and revokes all sessions for that account. |
| `POST /auth/password/reset` | Redeems an unexpired, one-time reset token and revokes all sessions for its account. |
| `POST /staff/invitations` | Issues a scoped staff invitation with a one-time token. |
| `POST /staff/invitations/accept` | Redeems the invitation and creates the scoped staff account. |
| `DELETE /staff/invitations/:invitationSlug` | Revokes a pending invitation. |
| `GET /staff/memberships` | Lists staff accounts within the caller's allowed scope. |
| `PUT /staff/memberships/:membershipSlug` | Updates the role, grants, or account status and revokes existing sessions. |
| `POST /staff/memberships/:membershipSlug/password-reset` | Lets the business owner issue a reset token for another active staff account. |
| `GET /roles`, `POST /roles` | Lists role presets and business roles or creates a custom staff role. |
| `POST /outlets/:outletSlug/device-enrollments` | Issues a short-lived code for a register, printer, or KDS device. |
| `POST /devices/credentials`, `GET /devices/session`, `POST /devices/credentials/rotate` | Exchanges the enrollment code, reads the bearer credential scope, or replaces the bearer token. |
| `DELETE /outlets/:outletSlug/devices/:deviceSlug` | Revokes an outlet device and its credential. |
| `GET /outlets` | Lists authorized outlets with cursor pagination. |
| `GET /outlets/:outletSlug` | Reads one authorized outlet by its immutable slug. |

The menu, cash drawer, receipt, checkout, and preparation endpoints are listed in the [counter pilot guide](../docs/counter-pilot.md#api-routes). Extended checkout, dining, guest QR, stock, purchases, and reporting are documented in the [local operations API map](../docs/local-operations.md#api-and-code-map).

See [payments and billing](../docs/billing.md) for bill and tender routes, eSewa configuration, and CBMS preparation.

Owners see their business's active outlets. Other staff roles see the outlets granted by membership. Sessions store a digest of the cookie token. Sign-in uses scrypt password hashes.

### Staff account and device procedures

- Keep a persistent `AUTH_TOKEN_SECRET` in `backend/.env` for invitation, reset, and device enrollment issuance. Use a base64url-encoded, cryptographically random 32-byte value. One way to generate it is `node -e 'process.stdout.write(require("node:crypto").randomBytes(32).toString("base64url"))'`. Existing stored digests continue to validate issued tokens. Keep a stable secret for consistent issuance retries.
- Authenticate as the owner or authorized outlet admin. Use the cookie and the `X-CSRF-Token` from `GET /auth/session` for protected writes. Set `Idempotency-Key` when issuing an invitation, creating a role, updating a membership, issuing a password reset, or enrolling a device. A retry with the same key and request returns the original result within the same staff grant scope.
- Share an invitation token with the intended recipient through a private channel. They submit it with their name and a password of at least 12 characters. Invitations expire within seven days and become unusable after acceptance or revocation. An owner-issued password reset works for 30 minutes and can be used once. The local API returns these tokens for manual delivery.
- The owner manages business-wide roles and can assign the outlet admin, finance, and custom roles. Outlet admins can assign operational presets to staff whose current and proposed grants fit entirely inside their assigned outlets. The staff endpoints protect owner accounts from reassignment, suspension, and removal.
- Outlet and station grants use resource slugs. Omit `stationSlugs` on a membership update to keep existing station grants inside the new outlet set. Supply an empty array to clear them. A removed membership is retained for history and its grants are cleared. Custom roles can only use permissions from the backend catalog. Identity administration and device enrollment are reserved for built-in roles.
- Device enrollment codes expire in 15 minutes. Exchange one for an eight-hour bearer credential. Rotate an active credential before it expires. KDS devices require an active station in the selected outlet. Revocation immediately invalidates the credential. Customer QR flows use the public ordering surface. Staff login rejects customer and device roles.

For request and response schemas, see [OpenAPI](../docs/api/openapi.json). Run `npm run test:auth` with `AUTH_TEST_DATABASE_URL` pointing at an empty migrated local database named `cafe_pos_auth_test` or `cafe_pos_auth_test_<number>`. The test creates fixtures and leaves the development database alone.

Use `npm run check` for type checks, `npm run build` for compiled assets, and `npm start` to start the compiled API.

## Backend structure

Import internal code with `@/`, which maps to `backend/src/`. For example, `import { prisma } from "@/infrastructure/database/client"` uses the configured database client. Use `@/prisma/generated/client` to import the generated Prisma client or its types. The development server, Prisma seed, and integration test scripts resolve these aliases through `tsx`. The build rewrites aliases to relative `.js` imports so `npm start` runs the compiled server with plain Node.

`prisma/schema.prisma` configures the client and PostgreSQL datasource. Each database model has its own file in `prisma/models/`. Prisma generates the client in `prisma/generated/` and reads SQL migration history from `prisma/migrations/`.
