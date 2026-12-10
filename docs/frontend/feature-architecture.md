# Frontend Design for Vite and React

This design guide includes proposed workflows. See the [current operations guide](../local-operations.md) and [React source tree](../structure/frontend.md) for available features.


## Implemented Figma workspace

The staff workspace defaults to a warm dark palette and keeps the staff member’s saved theme. It uses the existing shadcn Base UI sidebar, cards, dialogs, form controls, and status badges. The layout uses available content width to decide when to place details beside the main workspace. Wide tables scroll within their panels on phones.

| Reference screen | Implemented workspace |
| --- | --- |
| Admin and executive dashboard | **Overview** shows sales, fiscal VAT, collections, branch activity, and operating alerts. |
| Counter POS and split tender | **Cash counter** shows the live catalog and cart. **Billing** shows the source items, collected amount, and remaining balance next to the payment controls when space permits. |
| Kitchen and barista display, dining floor, and expeditor | **Preparation board**, **Dining floor**, and **Handoff** show station tickets, table activity, and handoff readiness from the selected outlet. |
| Cashier daybook and closeout | **Daybook and drawer** shows collections by payment method alongside the selected register’s cash ledger and physical count. |
| Role dashboard and permission editor | **Staff access** shows role cards, a sortable matrix, and a permission-switch editor for authorized role managers. |
| Audit log and CBMS discrepancies | **Audit log** provides an event inspector. **Fiscal documents** shows submission status, response codes, and source receipt tax amounts. |

React Query caches reads by staff session and outlet, passes cancellation signals to Axios, and refreshes affected queries after commands. Routes load on demand, and the role matrix skips rerendering while the permission editor is in use.

## Design direction

The staff interface is a high-contrast working surface with dense product and order lists, large touch actions, and totals that stay visible. Use a warm neutral background, white work areas, and a deep rust accent. Keep the guest menu lighter and photo-led. Give the owner dashboard more density through data tables and direct drill-downs. All four surfaces share controls and status language.

| Token | Proposed value and purpose |
| --- | --- |
| Canvas and surface | `#F7F5F0` canvas, `#FFFFFF` panel, `#211E19` primary text. |
| Muted and borders | `#514A42` secondary text, `#D5CEC4` decorative border, `#746A60` boundary where the border identifies a control. |
| Brand and focus | `#8B3B16` primary with white text. Two-part focus ring with `#1D4ED8` and a surface-colored separator. |
| Status | `#166534` ready or confirmed, `#854D0E` pending or review, `#991B1B` failed or destructive, all with visible state text and when useful an icon. |
| Type | Inter or system sans for English, a tested Devanagari fallback for Nepali, and tabular numerals for prices, timers and reports. Base 16 px. |
| Interaction | 44×44 px minimum hit area for primary staff and guest controls. Keep tap spacing deliberate, use 8 px increments, and account for display zoom and safe areas. |

Measure actual text/background contrast, including disabled, alert and focus states. Use WCAG 2.2 AA as a release target. Use consistent status icons with text, support reduced motion, and keep all actions accessible without hover or dragging. [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## Screen map

Use the [role dashboard map](../build-plan-and-role-dashboards.md) for role landing pages and outlet-prefixed routes. The route families below are expressed relative to the active outlet where applicable. Cashier, floor, station, and stock views use the same immutable outlet slugs as the API.

| Route | Audience | Essential content and action |
| --- | --- | --- |
| `/sign-in` | Staff | Sign in, recover account, choose outlet if several are allowed, and confirm register or station. |
| `/pos` | Cashier or server | Channel, search, categories, favorites, products, modifier dialog, cart, hold, send, checkout. |
| `/orders` and `/orders/:orderSlug` | Floor and shift staff | Filters, assigned user, order and ticket history, sent items, changes, payment balance and handoff. |
| `/floor` and `/reservations` | Floor staff | Spaces, tables, seats, table status, bookings, guest count, opening rounds, table moves and merges. |
| `/kds/:stationSlug` and `/expo` | Kitchen, bar and expeditor | Station lanes, ticket age and time due, notes and modifiers, preparation and acknowledgement, hold or handoff. |
| `/register` | Cashier and manager | Opening float, cash movements, cash count, variance, closed sessions and approvals. |
| `/manage/menu` and `/manage/services` | Admin | Catalog, modifiers, combos, publish previews, sold-out overrides, channel schedules, pricing, delivery fees and QR. |
| `/manage/inventory` and `/manage/purchasing` | Stock and purchasing users | Balances, movements, recipes, counts, waste, POs, receipts, batch prep and transfers. |
| `/manage/finance` and `/manage/reports` | Manager and finance | Invoices, refunds, outstanding credit, settlement, ledgers, daybook, outlet comparison and export. |
| `/manage/settings` | Owner or admin | Users, roles, devices, printer setup, ticket templates, locations, brand, legal issuer and reporting settings. |
| `/m/:token` and `/track/:token` | Guest | Current menu, checkout, own order details and permitted order progress. |
| `/account` | Customer | Contact preferences, own receipts and loyalty if the outlet enables the portal. |

## Counter layout

Desktop from about 1024 px uses a left-to-right catalog and fixed-width cart within the working area. Keep headers sticky and scroll the catalog and cart independently. At 768–1023 px use a narrow cart pane or accessible sheet. On phones use a single catalog column with a bottom cart button showing item count and total. Opening the cart gives it a full-height screen with a back action that preserves state.

```text
┌ Cafe Pos    Outlet ▾  Drawer open  Online  Operator ┐
│ POS   Orders   Tables   Register                   │
├ Order type ▾   Search menu… ┬ Current order        ┤
│ Favorites | Coffee | Food  │ 2 × Oat latte         │
│                             │   Large · Extra shot │
│ [Flat white]  [Oat latte]   │ 1 × Toasted sandwich  │
│ [Espresso]    [Sandwich]    │ Discount · NPR 70     │
│                             │ Total    NPR 900      │
│                             │ Hold   Send  Checkout│
└─────────────────────────────┴───────────────────────┘
```

- Search accepts a keyboard shortcut documented in the shortcut panel. Bind shortcuts only when input focus and screen context permit them. Restore lost focus after a modifier dialog.
- Tap a simple product to add it. Open a modifier dialog when a choice is required. Select size, milk and extras in logical order, show price impact, and preserve notes. Cart edits show clear quantities and prices.
- Use separate, available actions for **Hold**, **Send to prep**, and **Checkout**. A pay-first outlet shows the relevant action first and communicates the policy. Keep the current order context and outlet visible.
- Hold is an explicit saved draft with a name or reference. Show **Draft saved on this device** for a local unsynced change. Show **Sent to kitchen** only after the server acknowledges dispatch.

## Checkout and errors

Checkout shows subtotal, applied discounts, tax or charges, total, confirmed payments and remaining due. Show bill split controls only when the selected order supports them. A split preview lists items and rounding by share. Multiple tenders apply to the same bill, and each confirmed payment stays visible with its method and amount.

The cash panel shows amount due, amount tendered and change. The QR panel shows amount, payment reference, timer, and provider confirmation state. If confirmation is delayed, display **Checking payment** and the next authorized action. Use visible text for **Needs review**, **Fully paid**, **Receipt issued**, and **Print needs review**. Keep payment, invoice and printer statuses independent.

After a stale-pricing response, show the affected lines and changes. Require the cashier or guest to accept the new total before payment. After a double tap, disable duplicate submission while the request is pending and reuse its idempotency key when checking an uncertain outcome. Provide inline validation and a focusable summary for multiple errors.

## Kitchen and expeditor

```text
Espresso Bar  ·  4 waiting  ·  Online      All | Pending | Preparing | Ready
┌ A042   TAKEAWAY   02:40 elapsed ┐  ┌ T4   DINE-IN   04:10 elapsed ┐
│ 1  Oat latte                     │  │ 1 Flat white                  │
│    Large · Extra shot           │  │   Normal milk                 │
│ 1  Oat latte                     │  │ Change from cashier          │
│ [Start]              [Ready]    │  │ [Acknowledge change] [Ready]  │
└──────────────────────────────────┘  └───────────────────────────────┘
```

Use 18–22 px ticket text at workstation distances and test the real display at the pass. Label order type, due time, modifiers and dietary notes with dense, legible text. Allow filtered history and show new, added and cancelled quantities clearly. Preserve scroll and focus as new tickets arrive. A device offline state must remain visible, and cached ticket controls should reflect whether actions can be confirmed. On expo, group tickets by order and show missing items by station. Enable handoff when the appropriate requirements are met.

## Guest menu and management

Guest navigation favors categories, the basket and language selection. Images reserve space in the layout; support low-bandwidth use and default to a single column at small widths. Show the outlet, table or pickup context, availability, estimated order timing, prices and required modifiers. Use an outlet-owned address and a guest-specific tracking token. Every order confirmation shows its reference, payment state and next action.

The back office uses a wide navigation rail and a predictable list/detail pattern. Put outlet and business-date filters in report headers. Show an explicit preview before bulk menu publication, stock adjustment, reprint, refund, or close. Use data tables with proper headers, a summary with selected filters, and scoped exports. On mobile, stack list controls and provide selected columns or accessible detail views.

## React responsibilities

- Use route loaders or query hooks for server-backed data. Key caches by outlet and resource. On outlet or identity switch, remove results belonging to the former scope.
- Keep modal, cart editing and transient form state local to the feature. Persist recoverable drafts deliberately. Keep confirmed money, station readiness and final invoice amounts in server-backed state.
- Use one typed HTTP client for JSON, problem responses, CSRF headers and command keys. Separate payment confirmation polling from ordinary data refresh.
- The current app uses scoped query invalidation and polling for active workflows. SSE and cursor replay remain future work.
- Provide reusable components for status, permission-aware actions, money, dialog, menus, error summary, quantity control, receipt preview, empty state and connection banner.
- Lazy-load back-office modules and avoid unnecessary media on cashier and KDS surfaces. On touch and keyboard, verify the checkout footer never obscures focus.

## Current source layout

See [exact frontend tree](../structure/frontend.md) and [module boundaries](../architecture/module-boundaries.md). Existing route and API behavior is retained.
