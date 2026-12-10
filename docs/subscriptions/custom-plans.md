# Cafe POS — Custom Plans & Quotation Workflows (SAAS-003)

## 1. Platform-Admin-Created Custom Plans

1. Admin opens **Platform Subscriptions → Create custom plan** (or clicks **Prepare quote & assign** on a customer request).
2. Configures features, limits, negotiated prices (`monthly`, `quarterly`, `yearly`), and target `businessSlug`.
3. Submits `POST /api/v2/platform/custom-plans` (creating a `custom` + `private` plan and `custom_plan_assignments` record).
4. Private plans are excluded from `GET /api/v2/subscription-plans` and `GET /api/v2/subscription-plans/:slug` for unrelated businesses.

## 2. Customer-Requested Custom Plans

1. Business owner submits requirements via `POST /api/v2/businesses/:businessSlug/custom-plan-requests`.
2. Platform admin reviews via `GET /api/v2/platform/custom-plan-requests`, prepares a private custom plan quote (`POST /api/v2/platform/custom-plans`) or rejects (`POST /api/v2/platform/custom-plan-requests/:requestSlug/reject`).
3. Business owner views offers via `GET /api/v2/businesses/:businessSlug/custom-plan-offers` (expired offers transition to `expired` automatically).
4. Business owner accepts an active offer via `POST /api/v2/businesses/:businessSlug/custom-plan-offers/:offerSlug/accept`.
5. Activation/payment still executes through the verified SAAS-001 billing/invoice workflow (`POST /api/v2/businesses/:businessSlug/subscription/checkout` and verified payment settlement).
