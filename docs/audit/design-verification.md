# Design Verification (QA-002)

**Audit Date:** 2026-12-06

## 1. Design System & Shared UI Architecture
- **Tokens:** `frontend/src/design-system/tokens/` (`colors.css`, `typography.css`, `spacing.css`, `effects.css`) and `workspaces.css`.
- **Typography:** `Space Grotesk` (display/headings), `Hanken Grotesk` (body/controls, `tabular-nums` for totals), `JetBrains Mono` (identifiers/codes).
- **Themes:** Night shift (`dark`, `#121c20` canvas, `#1b282d` surface, `#90d9be` primary) and Day shift (`light`, `#eef3f1` canvas, `#fcfefd` surface, `#216756` primary), with theme-independent receipt paper tokens (`#fffdf3` / `#2b2118`).
- **Shared Components (`frontend/src/components/common/`):** `PageHeader`, `KpiCard`, `SurfacePanel`, `StatusBadge`, `EmptyState`, `ErrorState`, `StatStrip`, `DataFilterBar`, `OutletWorkspaceShell`, `ExternalLayout`, `AppBreadcrumb`, `ThemeToggle`.
- **Language:** Operational copy uses clear café terminology ("Business", "Payment", "Send to kitchen", "Amount due", "Purchasing", "Payment review").

## 2. Automated Layout & Accessibility Verification
- **Suite:** `frontend/test/e2e/route-design.spec.ts` + `workspace.view.spec.ts`
- **Viewports Verified:** Desktop (`1440×980`), Tablet (`820×1180`), Mobile (`390×844` & `Pixel 7`) across **Chromium, Firefox, and WebKit** (**45/45 passed**).
- **Checks Enforced:** Every public, tenant, outlet, role, and platform-admin route renders a visible heading, fits viewport width (`scrollWidth - clientWidth <= 2px`), and supports keyboard focus and dialog dismissal.
- **Screenshots:** Captured in `frontend/test-results/` during the Playwright run.
