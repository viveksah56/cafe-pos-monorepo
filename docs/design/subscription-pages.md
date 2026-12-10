# Cafe POS — Subscription Pages Design Documentation (SAAS-003)

## 1. Design System & Stitch Note

- Built using the Espresso Bar & Ember Terracotta palette and typography tokens in `DESIGN.md` (`Plus Jakarta Sans` + `JetBrains Mono` with `tabular-nums`).
- **Stitch MCP availability note:** The `StitchMCP` server was not connected in this runtime environment; therefore, no fabricated Stitch MCP previews were claimed. Instead, the installed Stitch `taste-design` / `design-md` / `shadcn` skill guidelines and `DESIGN.md` tokens were applied directly to the React + Tailwind v4 + Base UI component system, and real browser screenshots were captured via Playwright/browser verification.

## 2. Implemented Screens & Shared Components

1. **Public Pricing Page (`/pricing`)** — [pricing-page.tsx](file:///Users/bibeksah/Documents/ChatGPT/Cafe%20Pos/frontend/src/features/subscriptions/pages/pricing-page.tsx)
   - Dynamic `Monthly` / `Quarterly` / `Yearly` interval toggle (`Tabs`), responsive grid of shared `PricingCard`s, calculated annual savings badge, expandable `FeatureComparison` matrix, `CustomPlanRequestForm`, and FAQ section.
2. **Shared Pricing Card** — [pricing-card.tsx](file:///Users/bibeksah/Documents/ChatGPT/Cafe%20Pos/frontend/src/features/subscriptions/components/pricing-card.tsx)
   - Reused identically across `/pricing` and the Platform Admin live plan preview.
3. **Platform Admin Plan Management & 5-Step Wizard** — [subscription-admin-page.tsx](file:///Users/bibeksah/Documents/ChatGPT/Cafe%20Pos/frontend/src/features/platform/pages/subscription-admin-page.tsx), [plan-builder-dialog.tsx](file:///Users/bibeksah/Documents/ChatGPT/Cafe%20Pos/frontend/src/features/platform/subscriptions/components/plan-builder-dialog.tsx)
   - Summary KPI cards (`Total`, `Published`, `Draft`, `Archived`), search/status filters, subscriber counts, 5-step builder wizard (`Basic info`, `Pricing & trial`, `Categorized features`, `Resource limits`, `Preview & save`), duplicate/publish/unpublish/archive controls, and `Custom requests` management tab.
4. **Business Subscription & Custom Offers Page (`/subscription`)** — [subscription-page.tsx](file:///Users/bibeksah/Documents/ChatGPT/Cafe%20Pos/frontend/src/features/subscriptions/pages/subscription-page.tsx)
   - Displays current subscription, private custom plan offers with `Accept offer`, and direct custom plan request submission.
