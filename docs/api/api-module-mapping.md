# Backend-to-Frontend Module Mapping (API-001)

| Backend Module (`backend/src/modules/`) | Endpoints | Frontend API Module(s) |
|---|---:|---|
| `access-control` | 3 | `staff/api/staff.api.ts` |
| `audit` | 13 | `audit/api/audit.api.ts` |
| `auth` | 16 | `auth/api/auth.api.ts` |
| `billing` | 14 | `billing/api/billing.api.ts`, `billing/api/fiscal.api.ts`, `billing/api/receipts.api.ts` |
| `cash-register` | 6 | `pos/api/counter.api.ts` |
| `catalog` | 3 | `pos/api/counter.api.ts` |
| `customers` | 3 | `customers/api/customers.api.ts` |
| `delivery` | 6 | `delivery/api/delivery.api.ts` |
| `devices` | 5 | `devices/api/devices.api.ts` |
| `equipment` | 6 | `pos/api/counter.api.ts` |
| `guest-ordering` | 6 | `guest-ordering/api/guest.api.ts` |
| `health` | 2 | `system/api/system.api.ts` |
| `inventory` | 9 | `pos/api/counter.api.ts` |
| `kitchen` | 5 | `pos/api/counter.api.ts` |
| `loyalty` | 5 | `customers/api/customers.api.ts` |
| `orders` | 7 | `pos/api/counter.api.ts` |
| `outlets` | 4 | `outlets/api/outlets.api.ts` |
| `payments` | 19 | `payments/api/payments.api.ts`, `payments/api/merchant-config.api.ts`, `payments/api/payment-recovery.api.ts` |
| `platform` | 30 | `platform/api/platform.api.ts`, `platform/{businesses,directory,finance,integrations,operations,security,settings,support}/api/*.api.ts` |
| `procurement` | 3 | `pos/api/counter.api.ts` |
| `reports` | 5 | `reports/api/reports.api.ts`, `reports/api/sales.api.ts`, `dashboards/api/dashboard.api.ts`, `platform/dashboard/api/dashboard.api.ts` |
| `staff` | 6 | `staff/api/staff.api.ts` |
| `subscriptions` | 37 | `subscriptions/api/subscriptions.api.ts`, `subscriptions/api/entitlements.api.ts`, `platform/api/platform.api.ts` |
| `suppliers` | 2 | `pos/api/counter.api.ts` |
| `synchronization` | 4 | Offline sync / POS bootstrap (client sync queue) |
| `tables` | 10 | `pos/api/counter.api.ts` |
| `tenants` | 2 | `tenants/api/business.api.ts` |
| **Total** | **231** | **32 modular API files** |
