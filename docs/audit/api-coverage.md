# Frontend & Backend Endpoint-Level API Coverage Matrix (QA-003)

**Audit Date:** 2026-12-06  
**Mount Prefix:** `/api/v2` (and `/api/v1` when `ENABLE_LEGACY_API_V1=true`), defined in `backend/src/routes/v1.routes.ts`.

## 1. Client-Facing Endpoint Matrix

| Method & Route | Backend Owning Module | Frontend API Function (`features/*/api/`) | Consuming Hook / Page | Required Permission | Integration / E2E Test | Runtime Status |
| --- | --- | --- | --- | --- | --- | --- |
| `POST /auth/login`, `POST /auth/logout`, `GET /auth/session`, `POST /auth/register` | `auth`, `tenants` | `auth.api.ts` | `use-session.ts` / `sign-in.tsx`, `sign-up-form.tsx` | Public / Session | `test:auth`, `auth.spec.ts` | **Verified** |
| `POST /auth/mfa/*`, `POST /auth/password/*` | `auth` | `auth.api.ts` | `account-security-page.tsx` | Authenticated | `test:mfa-recovery` | **Verified** |
| `GET/POST /staff/*`, `GET/POST/PUT /roles/*` | `staff`, `access-control` | `staff.api.ts` | `staff-page.tsx`, `redeem-staff.tsx` | `staff.view`, `roles.view`, `roles.manage` | `test:auth`, `access.spec.ts` | **Verified** |
| `GET/PATCH /business`, `GET/POST/PATCH /outlets*` | `tenants`, `outlets` | `business.api.ts`, `outlets.api.ts` | `use-outlets.ts` / `OutletsPage`, `OutletRoute` | `outlet.read`, `outlet.create`, `outlet.settings.manage` | `test:tenant`, `route-design.spec.ts` | **Verified** |
| `GET/POST /customers*`, `GET/POST /loyalty/*`, `POST /outlets/:slug/loyalty/*` | `customers`, `loyalty` | `customers.api.ts` | `customers-page.tsx` | `order.create`, `catalog.manage` | `test:ux001` | **Verified** |
| `GET/POST /outlets/:slug/couriers*`, `GET/POST /outlets/:slug/deliveries*` | `delivery` | `delivery.api.ts` | `delivery-page.tsx` | `order.create` | `test:ux001`, `route-design.spec.ts` | **Verified** |
| `GET/POST /outlets/:slug/sync/*` | `synchronization` | `devices` / sync APIs | `use-outlets` / device sync | `order.create` | `test:ux001` | **Verified** |
| `GET/POST /outlets/:slug/counter/*`, `holds/*`, `scheduled/*` | `orders`, `catalog`, `cash-register` | `counter.api.ts` | `use-counter.ts` / `counter-page.tsx`, `fulfillment-page.tsx` | `catalog.read`, `order.create`, `drawer.view` | `test:counter`, `operations.spec.ts` | **Verified** |
| `GET/POST /outlets/:slug/prep/*`, `expo/*` | `kitchen` | `counter.api.ts` | `prep-page.tsx`, `expo-page.tsx` | `station.view`, `ticket.view`, `ticket.advance` | `test:counter`, `kitchen.spec.ts` | **Verified** |
| `GET/POST /outlets/:slug/floor/*`, `/guest/*` | `tables`, `guest-ordering` | `guest.api.ts`, `counter.api.ts` | `floor-page.tsx`, `guest-page.tsx` | `floor.view` / Guest token | `test:counter`, `operations.spec.ts` | **Verified** |
| `GET/POST /outlets/:slug/billing/*`, `payments/*`, `settlements/*` | `billing`, `payments` | `billing.api.ts`, `payments.api.ts`, `payment-recovery.api.ts`, `merchant-config.api.ts` | `billing-page.tsx`, `payment-review-page.tsx`, `settlements-page.tsx` | `bill.view`, `payment.create`, `payment.review`, `finance.settle` | `test:counter`, `payments.spec.ts` | **Verified (mocked gateways)** |
| `GET/POST /outlets/:slug/fiscal*` | `billing/fiscal` | `fiscal.api.ts` | `fiscal-page.tsx` | `fiscal.view`, `fiscal.prepare` | `test:counter`, `fiscal.spec.ts` | **Verified (live CBMS disabled)** |
| `GET/POST/PUT /outlets/:slug/inventory/*`, `procurement/*`, `transfers/*`, `suppliers/*`, `equipment/*` | `inventory`, `procurement`, `suppliers`, `equipment` | `counter.api.ts` | `inventory-page.tsx`, `procurement-page.tsx`, `equipment-page.tsx` | `stock.view`, `purchase.view`, `register.manage` | `test:counter`, `operations.spec.ts` | **Verified** |
| `GET /reports/*`, `GET /dashboards/*`, `GET/POST /audit/*` | `reports`, `audit` | `reports.api.ts`, `dashboard.api.ts`, `audit.api.ts` | `outlet-summary-page.tsx`, `owner-dashboard.tsx`, `audit-page.tsx` | `reports.sales.read`, `audit.read` | `test:audit`, `test:counter` | **Verified** |
| `GET/POST /subscriptions/*`, `GET /entitlements` | `subscriptions` | `subscriptions.api.ts` | `use-subscriptions.ts`, `use-entitlements.ts` / `pricing-page.tsx`, `subscription-page.tsx` | Public / `role-owner` | `test:subscription`, `test:entitlements`, `subscriptions.spec.ts` | **Verified** |
| `GET/POST/PATCH /platform/*` | `platform` | `platform/*/api/*.api.ts` | `platform-*-page.tsx` (10 pages) | `platform.manage` | `test:contract`, `route-design.spec.ts` | **Verified** |

## 2. Backend-Only Probes, Jobs & External Callbacks
- **Health Probes:** `GET /api/v2/health/live`, `GET /api/v2/health/ready` (`health` module — container liveness/readiness).
- **Customer Checkout Link:** `GET /api/v2/payments/checkout` (`payments/checkout/checkout-link.ts` — rate-limited customer QR redirect).
- **Background Jobs & Scripts:** `npm run subscriptions:tick` (`subscriptions/jobs/run-subscription-lifecycle.ts`), `npm run payments:migrate-credentials`, `audit-retention.job.ts`.
