# Feature Coverage Matrix (QA-002)

**Audit Date:** 2026-12-06

| Feature / Module | Backend MVC | Frontend UI & API | Automated Tests | Status |
| --- | --- | --- | --- | --- |
| Auth, Sessions, MFA & Recovery | `auth` (27 MVC modules complete) | `sign-in`, `account-security-page`, `redeem-staff` | `test:auth`, `test:mfa-recovery`, `auth.spec.ts` | `COMPLETE_VERIFIED` (SMTP external) |
| RBAC & Staff Access | `access-control`, `staff` | `staff-page`, `permission-route`, `workspace-access` | `test:auth`, `access.spec.ts` | `COMPLETE_VERIFIED` |
| Multi-Tenancy & Outlets | `tenants`, `outlets` | `OutletsPage`, `OutletRoute`, `business-branding-panel` | `test:tenant`, `route-design.spec.ts` | `COMPLETE_VERIFIED` |
| POS Counter & Held Orders | `orders`, `orders/holds`, `orders/scheduled` | `counter-page`, `cashier-pos-page`, `held-orders`, `fulfillment-page` | `test:counter`, `operations.spec.ts` | `COMPLETE_VERIFIED` |
| Kitchen Prep & Expo | `kitchen`, `kitchen/expo` | `prep-page`, `kitchen-display-page`, `expo-page` | `test:counter`, `kitchen.spec.ts` | `COMPLETE_VERIFIED` |
| Dining Floor & Guest QR | `tables`, `guest-ordering` | `floor-page`, `waiter-dashboard-page`, `guest-page` | `test:counter`, `operations.spec.ts` | `COMPLETE_VERIFIED` |
| Billing, Receipts & Taxes | `billing/bills`, `billing/receipts`, `billing/taxes` | `billing-page`, `finance-page` | `test:counter`, `tax-calculator.test.ts` | `COMPLETE_VERIFIED` (statutory sign-off pending) |
| Payments, Recovery & Settlements | `payments/*` | `customer-checkout-page`, `payment-review-page`, `settlements-page`, `gateways-panel` | `test:counter`, `payments.spec.ts`, `gateway-*.test.ts` | `PARTIAL` (live merchant creds external) |
| Fiscal (CBMS) | `billing/fiscal` | `fiscal-page`, `fiscal-preview` | `cbms-qualification.test.ts`, `fiscal.spec.ts` | `EXTERNAL_BLOCKER` (IRD authorization) |
| Cash Register & Daybook | `cash-register` | `daybook-page`, `drawer-control` | `test:counter`, `operations.spec.ts` | `COMPLETE_VERIFIED` |
| Inventory, Purchasing & Transfers | `inventory`, `inventory/transfers`, `procurement`, `suppliers` | `inventory-page`, `procurement-page` | `test:counter`, `operations.spec.ts` | `COMPLETE_VERIFIED` |
| Customers & Loyalty | `customers`, `loyalty` | `customers-page` | `test:ux001`, `ux001-domain.test.ts` | `COMPLETE_VERIFIED` |
| Delivery & Couriers | `delivery` | `delivery-page` | `test:ux001`, `ux001-domain.test.ts` | `COMPLETE_VERIFIED` |
| Offline Sync & Devices | `synchronization`, `devices` | `devices` / sync APIs | `test:ux001`, `ux001-domain.test.ts` | `COMPLETE_VERIFIED` |
| Audit Explorer & Retention | `audit` | `audit-page` | `test:audit`, `audit-retention.unit.test.ts` | `COMPLETE_VERIFIED` |
| Subscriptions & Entitlements | `subscriptions` | `pricing-page`, `subscription-page` | `test:subscription`, `test:entitlements`, `subscriptions.spec.ts` | `PARTIAL` (commercial terms & live checkout external) |
| Platform Admin | `platform` | 10 `/platform-admin/*` pages | `test:contract`, `route-design.spec.ts` | `COMPLETE_VERIFIED` |
