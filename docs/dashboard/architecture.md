# Cafe POS — Role-Based Dashboard Architecture (UI-002)

## 1. Overview

Cafe POS dashboards are organized around RBAC permissions, tenant (`businessSlug`) and branch (`outletSlug`) isolation, and SAAS-002 subscription entitlements.

## 2. Backend Read Models (`backend/src/modules/reports/dashboards/`)

- `GET /api/v2/dashboards/summary` — Business & outlet sales, tender mix, channel mix, hourly distribution, top items, and operational drawer/ticket/table counts.
- `GET /api/v2/dashboards/platform` — Platform-admin-only (`platform.manage`) SaaS subscription MRR/ARR, collected/outstanding subscription invoices, active/trial/past-due/cancelled counts, plan distribution, churn & trial conversion, and pending custom plan requests. Restaurant customer sales are strictly excluded from Cafe POS SaaS revenue.
- `GET /api/v2/dashboards/role-summary` — Permission-scoped operational counts (inventory, low-stock, pending POs, open orders, active deliveries, customers, open drawers) and actionable alerts.

## 3. Shared Frontend Dashboard Components (`frontend/src/components/dashboard/dashboard-shell.tsx`)

- `DashboardGrid`, `DashboardSection`, `DashboardRefreshBar`, `QuickActions`, `AlertPanel`, paired with `PageHeader`, `KpiCard`, and `StatusBadge`.
