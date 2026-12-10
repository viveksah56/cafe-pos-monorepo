# TanStack Query Keys Registry (API-001)

All tenant-scoped queries include `session.businessSlug` (and `outlet` where outlet-scoped) so cached responses never leak across tenants, outlets, or sessions:
- **POS & Outlet Counter**: `[session.businessSlug, session.userSlug, outlet, endpoint]` (`counterKey` in `features/pos/hooks/use-counter.ts`)
- **Customers & Loyalty**: `["customers", session.businessSlug, search?]`, `["loyalty-programs", session.businessSlug]`, `["customer-loyalty", session.businessSlug, customerSlug]`
- **Delivery & Couriers**: `["couriers", session.businessSlug, outlet]`, `["deliveries", session.businessSlug, outlet]`
- **Subscriptions & Entitlements**: `["subscription", businessSlug, ...]`, `["entitlements", businessSlug]`
- **Dashboards**: `["dashboards", "summary", session.businessSlug, outletSlug]`, `["platform", "dashboard", session.userSlug]`
- **Platform Admin**: `["platform", "businesses", search, statusFilter]`, `["platform", "business-detail", slug]`, `["platform", "outlets"]`, `["platform", "users", search]`, `["platform", "devices"]`, `["platform", "invoices"]`, `["platform", "subscription-payments"]`, `["platform", "coupons"]`, `["platform", "integrations"]`, `["platform", "operations-health"]`, `["platform", "administrators"]`, `["platform", "security-events"]`, `["platform", "settings"]`, `["platform", "feature-flags"]`, `["platform", "support-tickets"]`, `["platform", "announcements"]`
