# Cafe POS — Platform Administration Architecture (PLATFORM-001)

## 1. Workspace Isolation & RBAC

- All platform endpoints live under `/api/v2/platform/*` (and `/api/v2/dashboards/platform`) and require `platform.manage` via `staffRequest` / `staffMutation` + `Idempotency-Key` + `recordAudit`.
- Platform administrator accounts (`role-platform-admin`) operate in a dedicated `Platform` workspace and do not inherit restaurant-level permissions.

## 2. Navigation & Modules (`frontend/src/features/platform/`)

- **Overview:** `PlatformAdminDashboardPage` (`/platform-admin/dashboard`)
- **Business Management:** `PlatformBusinessesPage` (`/platform-admin/businesses`), `PlatformDirectoryPage` (`/platform-admin/directory`)
- **Commercial & Finance:** `SubscriptionAdminPage` (`/platform-admin/subscriptions`), `PlatformFinancePage` (`/platform-admin/finance`)
- **Support & Integrations:** `PlatformSupportPage` (`/platform-admin/support`), `PlatformIntegrationsPage` (`/platform-admin/integrations`)
- **Security & Operations:** `PlatformSecurityPage` (`/platform-admin/security`), `AuditPage` (`/audit`), `PlatformOperationsPage` (`/platform-admin/operations`), `PlatformSettingsPage` (`/platform-admin/settings`)
