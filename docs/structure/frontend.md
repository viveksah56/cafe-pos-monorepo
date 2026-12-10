# Frontend file tree

```text
frontend/
├── public/
│   └── images/
│       └── cafe-login.jpg
├── src/
│   ├── app/
│   │   ├── layouts/
│   │   │   ├── kitchen-layout.tsx
│   │   │   ├── layout-shared.tsx
│   │   │   ├── platform-admin-layout.tsx
│   │   │   ├── tenant-layout.tsx
│   │   │   └── waiter-layout.tsx
│   │   ├── providers/
│   │   │   ├── root-providers.tsx
│   │   │   └── theme-provider.tsx
│   │   ├── router/
│   │   │   ├── index.tsx
│   │   │   ├── outlet-navigation.ts
│   │   │   ├── permission-route.tsx
│   │   │   ├── protected-route.tsx
│   │   │   ├── routes.ts
│   │   │   └── workspace-access.ts
│   │   └── App.tsx
│   ├── components/
│   │   ├── common/
│   │   │   ├── kpi-card.tsx
│   │   │   ├── page-header.tsx
│   │   │   └── theme-toggle.tsx
│   │   ├── data-table/
│   │   │   └── records-table.tsx
│   │   ├── dialogs/
│   │   │   ├── action-modal.tsx
│   │   │   └── operation-dialog.tsx
│   │   ├── sidebar/
│   │   │   └── workspace-sidebar.tsx
│   │   └── ui/
│   │       ├── accordion.tsx
│   │       ├── alert-dialog.tsx
│   │       ├── alert.tsx
│   │       ├── aspect-ratio.tsx
│   │       ├── attachment.tsx
│   │       ├── avatar.tsx
│   │       ├── badge.tsx
│   │       ├── breadcrumb.tsx
│   │       ├── bubble.tsx
│   │       ├── button-group.tsx
│   │       ├── button.tsx
│   │       ├── calendar.tsx
│   │       ├── card.tsx
│   │       ├── carousel.tsx
│   │       ├── chart.tsx
│   │       ├── checkbox.tsx
│   │       ├── code-block.tsx
│   │       ├── collapsible.tsx
│   │       ├── combobox.tsx
│   │       ├── command.tsx
│   │       ├── context-menu.tsx
│   │       ├── dialog.tsx
│   │       ├── direction.tsx
│   │       ├── drawer.tsx
│   │       ├── dropdown-menu.tsx
│   │       ├── empty.tsx
│   │       ├── field.tsx
│   │       ├── hover-card.tsx
│   │       ├── input-group.tsx
│   │       ├── input-otp.tsx
│   │       ├── input.tsx
│   │       ├── item.tsx
│   │       ├── kbd.tsx
│   │       ├── label.tsx
│   │       ├── marker.tsx
│   │       ├── menubar.tsx
│   │       ├── message-scroller.tsx
│   │       ├── message.tsx
│   │       ├── native-select.tsx
│   │       ├── navigation-menu.tsx
│   │       ├── pagination.tsx
│   │       ├── popover.tsx
│   │       ├── progress.tsx
│   │       ├── questionnaire.tsx
│   │       ├── radio-group.tsx
│   │       ├── resizable.tsx
│   │       ├── scroll-area.tsx
│   │       ├── select.tsx
│   │       ├── separator.tsx
│   │       ├── sheet.tsx
│   │       ├── sidebar.tsx
│   │       ├── skeleton.tsx
│   │       ├── slider.tsx
│   │       ├── spinner.tsx
│   │       ├── switch.tsx
│   │       ├── table.tsx
│   │       ├── tabs.tsx
│   │       ├── textarea.tsx
│   │       ├── toast.tsx
│   │       ├── toggle-group.tsx
│   │       ├── toggle.tsx
│   │       ├── tooltip.tsx
│   │       └── trace.tsx
│   ├── config/
│   │   └── constants.ts
│   ├── features/
│   │   ├── audit/
│   │   │   ├── api/
│   │   │   │   └── audit.api.ts
│   │   │   ├── hooks/
│   │   │   │   └── use-audit.ts
│   │   │   ├── pages/
│   │   │   │   └── audit-page.tsx
│   │   │   └── types/
│   │   │       └── audit.types.ts
│   │   ├── auth/
│   │   │   ├── api/
│   │   │   │   └── auth.api.ts
│   │   │   ├── components/
│   │   │   │   ├── portal-header.tsx
│   │   │   │   ├── sign-out-action.tsx
│   │   │   │   └── sign-up-form.tsx
│   │   │   ├── hooks/
│   │   │   │   └── use-session.ts
│   │   │   ├── pages/
│   │   │   │   ├── sign-in.tsx
│   │   │   │   └── unauthorized-page.tsx
│   │   │   ├── schemas/
│   │   │   │   └── sign-in.validation.ts
│   │   │   ├── state/
│   │   │   │   └── auth.store.ts
│   │   │   └── types/
│   │   │       ├── credentials.types.ts
│   │   │       └── session.types.ts
│   │   ├── billing/
│   │   │   ├── api/
│   │   │   │   ├── billing.api.ts
│   │   │   │   ├── fiscal.api.ts
│   │   │   │   └── receipts.api.ts
│   │   │   ├── components/
│   │   │   │   ├── bill-plan.tsx
│   │   │   │   ├── fiscal-preview.tsx
│   │   │   │   └── receipt-dialog.tsx
│   │   │   ├── pages/
│   │   │   │   ├── billing-page.tsx
│   │   │   │   └── fiscal-page.tsx
│   │   │   └── types/
│   │   │       ├── billing.types.ts
│   │   │       ├── fiscal.types.ts
│   │   │       └── receipt.types.ts
│   │   ├── cash-register/
│   │   │   ├── components/
│   │   │   │   └── drawer-control.tsx
│   │   │   ├── pages/
│   │   │   │   └── daybook-page.tsx
│   │   │   └── types/
│   │   │       └── register.types.ts
│   │   ├── catalog/
│   │   │   ├── pages/
│   │   │   │   └── menu-page.tsx
│   │   │   └── types/
│   │   │       └── menu.types.ts
│   │   ├── dashboards/
│   │   │   ├── api/
│   │   │   │   └── dashboard.api.ts
│   │   │   ├── components/
│   │   │   │   └── owner-charts.tsx
│   │   │   ├── hooks/
│   │   │   │   └── use-dashboard.ts
│   │   │   ├── pages/
│   │   │   │   ├── dashboards-page.tsx
│   │   │   │   ├── manager-dashboard.tsx
│   │   │   │   └── owner-dashboard.tsx
│   │   │   └── types/
│   │   │       └── dashboard.types.ts
│   │   ├── devices/
│   │   │   └── api/
│   │   │       └── devices.api.ts
│   │   ├── equipment/
│   │   │   └── pages/
│   │   │       └── equipment-page.tsx
│   │   ├── guest-ordering/
│   │   │   ├── api/
│   │   │   │   └── guest.api.ts
│   │   │   ├── components/
│   │   │   │   └── guest-floor.tsx
│   │   │   └── pages/
│   │   │       └── guest-page.tsx
│   │   ├── inventory/
│   │   │   └── pages/
│   │   │       └── inventory-page.tsx
│   │   ├── kitchen/
│   │   │   ├── pages/
│   │   │   │   ├── expo-page.tsx
│   │   │   │   ├── kitchen-display-page.tsx
│   │   │   │   └── prep-page.tsx
│   │   │   └── types/
│   │   │       └── prep.types.ts
│   │   ├── orders/
│   │   │   ├── components/
│   │   │   │   └── held-orders.tsx
│   │   │   ├── pages/
│   │   │   │   └── fulfillment-page.tsx
│   │   │   └── types/
│   │   │       └── line.types.ts
│   │   ├── outlets/
│   │   │   ├── api/
│   │   │   │   └── outlets.api.ts
│   │   │   ├── components/
│   │   │   │   ├── outlet-management.tsx
│   │   │   │   └── outlet-table.tsx
│   │   │   ├── hooks/
│   │   │   │   └── use-outlets.ts
│   │   │   └── types/
│   │   │       └── outlet.types.ts
│   │   ├── payments/
│   │   │   ├── api/
│   │   │   │   ├── merchant-config.api.ts
│   │   │   │   └── payments.api.ts
│   │   │   ├── components/
│   │   │   │   ├── checkout/
│   │   │   │   │   └── gateway-checkout-dialog.tsx
│   │   │   │   ├── gateways/
│   │   │   │   │   └── gateways-panel.tsx
│   │   │   │   └── refund-dialog.tsx
│   │   │   ├── pages/
│   │   │   │   ├── customer-checkout-page.tsx
│   │   │   │   └── settlements-page.tsx
│   │   │   └── types/
│   │   │       ├── checkout.types.ts
│   │   │       └── merchant-config.types.ts
│   │   ├── platform/
│   │   │   ├── api/
│   │   │   │   └── platform.api.ts
│   │   │   ├── hooks/
│   │   │   │   └── use-platform.ts
│   │   │   ├── pages/
│   │   │   │   └── platform-admin-dashboard.tsx
│   │   │   └── types/
│   │   │       └── platform.types.ts
│   │   ├── pos/
│   │   │   ├── api/
│   │   │   │   └── counter.api.ts
│   │   │   ├── hooks/
│   │   │   │   └── use-counter.ts
│   │   │   ├── pages/
│   │   │   │   ├── cashier-pos-page.tsx
│   │   │   │   └── counter-page.tsx
│   │   │   ├── state/
│   │   │   │   └── pos.store.ts
│   │   │   ├── types/
│   │   │   │   └── sale.types.ts
│   │   │   └── utils/
│   │   │       └── counter-access.ts
│   │   ├── procurement/
│   │   │   └── pages/
│   │   │       └── procurement-page.tsx
│   │   ├── reports/
│   │   │   ├── api/
│   │   │   │   ├── reports.api.ts
│   │   │   │   └── sales.api.ts
│   │   │   └── pages/
│   │   │       ├── finance-page.tsx
│   │   │       └── outlet-summary-page.tsx
│   │   ├── staff/
│   │   │   ├── api/
│   │   │   │   └── staff.api.ts
│   │   │   └── pages/
│   │   │       ├── redeem-staff.tsx
│   │   │       └── staff-page.tsx
│   │   ├── system/
│   │   │   ├── api/
│   │   │   │   └── system.api.ts
│   │   │   └── hooks/
│   │   │       └── use-service-readiness.ts
│   │   ├── tables/
│   │   │   └── pages/
│   │   │       ├── floor-page.tsx
│   │   │       └── waiter-dashboard-page.tsx
│   │   └── tenants/
│   │       ├── api/
│   │       │   └── business.api.ts
│   │       ├── components/
│   │       │   └── business-branding-panel.tsx
│   │       ├── hooks/
│   │       │   └── use-business.ts
│   │       └── types/
│   │           └── business.types.ts
│   ├── hooks/
│   │   ├── use-highlighted-code.ts
│   │   └── use-mobile.ts
│   ├── lib/
│   │   ├── api-error.ts
│   │   ├── api.ts
│   │   ├── cookies.ts
│   │   ├── highlighter.tsx
│   │   ├── money.ts
│   │   ├── permissions.ts
│   │   ├── query-client.ts
│   │   └── utils.ts
│   ├── shared/
│   │   └── api/
│   │       ├── api-error.types.ts
│   │       ├── api-response.types.ts
│   │       ├── index.ts
│   │       ├── pagination.types.ts
│   │       └── response-parser.ts
│   ├── index.css
│   └── main.tsx
├── test/
│   ├── api-response.test.ts
│   └── money.test.ts
├── components.json
├── index.html
├── package-lock.json
├── package.json
├── README.md
├── skills-lock.json
├── tsconfig.json
└── vite.config.ts
```
