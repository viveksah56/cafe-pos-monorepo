# Cafe POS — Layout, Typography, Accessibility & Responsive Guidelines

- **Administrative Layout:** `WorkspaceTopBar` -> `PageHeader` -> KPI `KpiCard` grid -> `FilterBar` / `SearchInput` -> `RecordsTable` / `Card` -> Pagination & `OperationDialog`.
- **Operational Layouts:** POS Counter (`CashierPosPage`), KDS (`KitchenDisplayPage`), and Floor (`WaiterDashboardPage`) use dedicated full-workspace operational layouts sharing the same semantic tokens.
- **Accessibility (WCAG 2.2 AA):** Visible `:focus-visible` `2px` `--ring` outlines, skip links (`.skip-link`), `role="status"` / `role="alert"` regions, and `StatusBadge` pairing icons + labels so color is never the sole indicator.
- **Responsive Viewports:** Verified at Desktop (`1440px`), Tablet (`768px`), and Mobile (`390px`) with collapsible sidebar, `overflow-x-auto` tables, and `44px+` touch targets.
