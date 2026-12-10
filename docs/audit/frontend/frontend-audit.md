# React feature and page audit

| Surface | Connected source | Verification and gaps |
| --- | --- | --- |
| Sign-in, signup and credentials | frontend/src/features/auth/api/auth.api.ts and app/router/protected-route.tsx | Backend, parser and Playwright authentication scenarios are covered. |
| Owner, manager and platform | features/dashboards/api/dashboard.api.ts, features/platform/api/platform.api.ts and app/router/workspace-access.ts | Server-backed; platform tenant directory is unpaged. |
| Staff, outlets and audit | features/staff, outlets and audit API folders | Scoped metadata and cursors connect to API; UI mutation paths lack browser coverage. |
| Counter, tables, prep and fulfillment | features/pos/api/counter.api.ts and the related feature pages | Real outlet operations and CSRF/idempotency paths. Core workflows have Chromium coverage with selective Firefox and WebKit keyboard checks. |
| Billing, checkout and reports | features/billing, payments and reports API folders | Signed checkout links, server verification, blob PDF/CSV and merchant field errors. Provider credentials remain external. |
| Guest | features/guest-ordering/api/guest.api.ts | Public bearer menu, order and tracking. No customer account portal. |
| Stock, procurement and equipment | inventory, procurement, equipment and devices feature folders | Actual outlet commands. Advanced ERP and durable printing queue are absent. |

lib/api.ts validates v2 with shared/api/response-parser.ts and preserves Axios envelope metadata, errors and cancellation. lib/query-client.ts disables automatic mutation retries and clears private queries on identity changes. Current package tests cover parser and transport error behavior. WEB-001 covers selected browser viewport, keyboard and focus scenarios. Further device and workflow coverage remains open.
