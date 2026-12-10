# Cafe POS — Complete Screen Inventory (UI-001)

Discovered from `frontend/src/app/router/routes.ts` and `frontend/src/features/**/pages/*.tsx` (34 page components + auth/sign-in).

| Route / Area | Source File | Audit Findings | Standardization / Action | Status |
|---|---|---|---|---|
| `/pricing` | `features/subscriptions/pages/pricing-page.tsx` | Redesigned with `DESIGN.md`, `Tabs` interval toggle, shared `PricingCard`, `FeatureComparison`, `CustomPlanRequestForm` | Standardized & verified | Done |
| `/sign-in` | `features/auth/pages/sign-in-page.tsx` | `#registration-plan` had duplicate `▼` chevron | Fixed via `NativeSelect` clipping wrapper | Done |
| `/app/subscription` | `features/subscriptions/pages/subscription-page.tsx` | Added private custom plan offers & request form | Standardized with shared tokens | Done |
| `/platform-admin/subscriptions` | `features/platform/pages/subscription-admin-page.tsx` | `TabsList` stretched; ad-hoc `emerald`/`amber` classes | Fixed `w-fit`, semantic `--status-*` tokens, 5-step wizard | Done |
| `/platform-admin/dashboard` | `features/platform/pages/platform-admin-dashboard.tsx` | Uses `PageHeader`, `KpiCard`, `RecordsTable` | Inherits centralized tokens | Audited |
| `/app/dashboard` | `features/dashboards/pages/owner-dashboard.tsx` | Uses `PageHeader`, `KpiCard`, `owner-charts` | Verified desktop/tablet/mobile | Audited |
| `/app/manager/dashboard` | `features/dashboards/pages/manager-dashboard.tsx` | Uses `PageHeader`, `KpiCard` | Inherits centralized tokens | Audited |
| `/app/pos` | `features/pos/pages/cashier-pos-page.tsx`, `counter-page.tsx` | Specialized operational POS layout | Verified desktop preview & E2E | Audited |
| `/kitchen/display` | `features/kitchen/pages/kitchen-display-page.tsx`, `prep-page.tsx`, `expo-page.tsx` | Specialized KDS layout | Inherits centralized tokens | Audited |
| `/waiter/dashboard` | `features/tables/pages/waiter-dashboard-page.tsx`, `floor-page.tsx` | Specialized floor/waiter layout | Inherits centralized tokens | Audited |
| `/app/billing`, `/app/fiscal` | `features/billing/pages/billing-page.tsx`, `fiscal-page.tsx`, `fiscal-preview.tsx` | Hardcoded `#fffdf3`/`#2b2118`/`#614d3f` in `fiscal-preview.tsx` | Migrated to `--receipt-*` semantic tokens | Done |
| `/pay`, `/payment-return`, `/app/payment-review`, `/app/settlements` | `features/payments/pages/*.tsx` | Uses `PageHeader`, `NativeSelect`, semantic badges | Inherits `NativeSelect` & token fixes | Audited |
| `/app/cash-register` | `features/cash-register/pages/daybook-page.tsx` | Uses `PageHeader`, `NativeSelect` | Inherits `NativeSelect` & token fixes | Audited |
| `/app/menu` | `features/catalog/pages/menu-page.tsx` | Uses `PageHeader`, `NativeSelect` | Inherits `NativeSelect` & token fixes | Audited |
| `/app/inventory`, `/app/procurement` | `features/inventory/pages/inventory-page.tsx`, `features/procurement/pages/procurement-page.tsx` | Uses `PageHeader`, `RecordsTable` | Inherits centralized tokens | Audited |
| `/app/customers` | `features/customers/pages/customers-page.tsx` | Uses `PageHeader`, `RecordsTable` | Inherits centralized tokens | Audited |
| `/app/delivery` | `features/delivery/pages/delivery-page.tsx` | Uses `PageHeader`, `RecordsTable` | Inherits centralized tokens | Audited |
| `/app/fulfillment` | `features/orders/pages/fulfillment-page.tsx` | Uses `PageHeader`, `RecordsTable` | Inherits centralized tokens | Audited |
| `/app/equipment` | `features/equipment/pages/equipment-page.tsx` | Uses `PageHeader`, `NativeSelect` | Inherits centralized tokens | Audited |
| `/guest/menu`, `/guest/track` | `features/guest-ordering/pages/guest-page.tsx` | Public guest QR ordering layout | Inherits centralized tokens | Audited |
| `/outlets`, `/staff`, `/reports`, `/audit`, `/account/security`, `/unauthorized` | `features/{staff,reports,audit,auth}/pages/*.tsx` | Consistent `PageHeader` & `RecordsTable` | Inherits centralized tokens | Audited |
