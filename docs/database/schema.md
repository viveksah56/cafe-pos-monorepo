# PostgreSQL schema

The active Prisma model files below map to the PostgreSQL tables of the same name. SQL migrations define database constraints, partial indexes and immutability rules. Migrations are applied in directory order.

| Domain | Model |
| --- | --- |
| audit | [`audit_logs`](../../backend/prisma/models/audit/audit_logs.prisma) |
| billing | [`bill_items`](../../backend/prisma/models/billing/bill_items.prisma) |
| billing | [`bills`](../../backend/prisma/models/billing/bills.prisma) |
| billing | [`fiscal_documents`](../../backend/prisma/models/billing/fiscal_documents.prisma) |
| billing | [`invoices`](../../backend/prisma/models/billing/invoices.prisma) |
| cash-register | [`drawer_movements`](../../backend/prisma/models/cash-register/drawer_movements.prisma) |
| cash-register | [`drawers`](../../backend/prisma/models/cash-register/drawers.prisma) |
| cash-register | [`registers`](../../backend/prisma/models/cash-register/registers.prisma) |
| catalog | [`modifiers`](../../backend/prisma/models/catalog/modifiers.prisma) |
| catalog | [`products`](../../backend/prisma/models/catalog/products.prisma) |
| catalog | [`variants`](../../backend/prisma/models/catalog/variants.prisma) |
| devices | [`devices`](../../backend/prisma/models/devices/devices.prisma) |
| guest-ordering | [`guest_orders`](../../backend/prisma/models/guest-ordering/guest_orders.prisma) |
| identity | [`roles`](../../backend/prisma/models/identity/roles.prisma) |
| identity | [`staff_invitations`](../../backend/prisma/models/identity/staff_invitations.prisma) |
| identity | [`staff_password_resets`](../../backend/prisma/models/identity/staff_password_resets.prisma) |
| identity | [`staff_sessions`](../../backend/prisma/models/identity/staff_sessions.prisma) |
| identity | [`users`](../../backend/prisma/models/identity/users.prisma) |
| inventory | [`recipes`](../../backend/prisma/models/inventory/recipes.prisma) |
| inventory | [`stock_items`](../../backend/prisma/models/inventory/stock_items.prisma) |
| inventory | [`stock_movements`](../../backend/prisma/models/inventory/stock_movements.prisma) |
| inventory | [`stock_transfers`](../../backend/prisma/models/inventory/stock_transfers.prisma) |
| kitchen | [`station_memberships`](../../backend/prisma/models/kitchen/station_memberships.prisma) |
| kitchen | [`stations`](../../backend/prisma/models/kitchen/stations.prisma) |
| kitchen | [`tickets`](../../backend/prisma/models/kitchen/tickets.prisma) |
| orders | [`held_orders`](../../backend/prisma/models/orders/held_orders.prisma) |
| orders | [`order_lines`](../../backend/prisma/models/orders/order_lines.prisma) |
| orders | [`orders`](../../backend/prisma/models/orders/orders.prisma) |
| orders | [`scheduled_orders`](../../backend/prisma/models/orders/scheduled_orders.prisma) |
| payments | [`billing_refunds`](../../backend/prisma/models/payments/billing_refunds.prisma) |
| payments | [`billing_settlements`](../../backend/prisma/models/payments/billing_settlements.prisma) |
| payments | [`billing_tenders`](../../backend/prisma/models/payments/billing_tenders.prisma) |
| payments | [`outlet_payment_gateways`](../../backend/prisma/models/payments/outlet_payment_gateways.prisma) |
| procurement | [`purchase_lines`](../../backend/prisma/models/procurement/purchase_lines.prisma) |
| procurement | [`purchase_orders`](../../backend/prisma/models/procurement/purchase_orders.prisma) |
| procurement | [`suppliers`](../../backend/prisma/models/procurement/suppliers.prisma) |
| shared | [`command_results`](../../backend/prisma/models/shared/command_results.prisma) |
| shared | [`resource_slugs`](../../backend/prisma/models/shared/resource_slugs.prisma) |
| tables | [`dining_tables`](../../backend/prisma/models/tables/dining_tables.prisma) |
| tables | [`reservations`](../../backend/prisma/models/tables/reservations.prisma) |
| tenancy | [`businesses`](../../backend/prisma/models/tenancy/businesses.prisma) |
| tenancy | [`outlet_memberships`](../../backend/prisma/models/tenancy/outlet_memberships.prisma) |
| tenancy | [`outlet_sequences`](../../backend/prisma/models/tenancy/outlet_sequences.prisma) |
| tenancy | [`outlets`](../../backend/prisma/models/tenancy/outlets.prisma) |

Operational quantities and payment amounts use integers in the units defined by each domain. Monetary API amounts are paisa. Provider references and checkout bearer tokens are separate from resource slugs. Existing database access relies on application scoping and database constraints. See [relationships](relationships.md), [migrations](migrations.md), and [tenant isolation](../security/tenant-isolation.md).

## Platform subscriptions

The `20261130000100_platform_subscriptions` migration adds `subscription_plans`, `subscription_plan_versions`, `subscription_plan_prices`, `subscription_plan_features`, `business_subscriptions`, `subscription_invoices`, `subscription_payments`, and `subscription_events`. Published prices and terms are insert-only. There is one current subscription per business, one open invoice per subscription, and one live payment attempt per invoice. Composite subscription ownership, scoped provider references and immutable invoice amount snapshots are enforced in PostgreSQL.

The migration creates empty commercial tables. Existing businesses, outlets, restaurant payments, invoices, and historical migrations are preserved. [Subscription database and API architecture](../subscriptions/architecture.md)

### Entitlement enforcement

SAAS-002 uses the existing subscription and plan-version models and counts active resources in their existing domains. It introduces no migration, usage counters or existing-tenant backfill. [Quota model](../subscriptions/plan-limits.md)
