# Cafe POS — SAAS-003 Implementation Report

**Task ID:** `SAAS-003` (Enhancement — registered without modifying original audit task identifiers)  
**Date:** 2026-12-04  
**Status:** Implemented & verified (Flutter SDK unavailable on host for `flutter analyze`)

## 1. Database Schema & Migration

- **Migration:** `backend/prisma/migrations/20261204000400_saas003_dynamic_and_custom_plans/migration.sql`
- **Modified models:**
  - `backend/prisma/models/subscriptions/subscription_plans.prisma` (`plan_type`, `status`, `visibility`, `is_recommended`, `display_order`, `badge_label`, `icon_name`, `accent_color`, `support_level`, `is_quote_based`)
  - `backend/prisma/models/subscriptions/subscription_plan_versions.prisma` (`is_published`, `notes`)
  - `backend/prisma/models/tenancy/businesses.prisma` (`custom_plan_assignments`, `custom_plan_requests`)
- **New models:**
  - `backend/prisma/models/subscriptions/subscription_feature_definitions.prisma`
  - `backend/prisma/models/subscriptions/subscription_plan_limits.prisma`
  - `backend/prisma/models/subscriptions/custom_plan_assignments.prisma`
  - `backend/prisma/models/subscriptions/custom_plan_requests.prisma`
- **Constraint update:** `subscription_price_values` relaxed to allow `amount_minor >= 0` (free/quote plans) and `interval IN ('monthly', 'quarterly', 'yearly')`.

## 2. Backend Implementation

- **Feature Registry:**
  - `backend/src/modules/subscriptions/features/features.constants.ts`
  - `backend/src/modules/subscriptions/features/features.repository.ts`
  - `backend/src/modules/subscriptions/features/features.service.ts`
- **Dynamic Plans & Seeding:**
  - `backend/src/modules/subscriptions/plans/plans.types.ts`
  - `backend/src/modules/subscriptions/plans/plans.service.ts`
  - `backend/src/modules/subscriptions/plans/seed-default-plans.ts` (`Free`, `Starter`, `Growth`, `Professional`, `Business`, `Enterprise`)
  - `backend/src/modules/subscriptions/subscriptions.status.ts` (added `quarterly` 3-month interval)
  - `backend/src/modules/subscriptions/entitlements/entitlements.constants.ts` & `entitlements.service.ts` (mandatory compliance/recovery features guarded)
- **Custom Plans & Requests:**
  - `backend/src/modules/subscriptions/custom-plans/custom-plans.schemas.ts`
  - `backend/src/modules/subscriptions/custom-plans/custom-plans.service.ts`
  - `backend/src/modules/subscriptions/custom-plans/custom-plans.controller.ts`
  - `backend/src/modules/subscriptions/subscriptions.routes.ts` & `subscriptions.controller.ts`

## 3. Frontend (React + Vite) & Stitch UI Redesign

- **Stitch MCP Note:** `StitchMCP` was not connected in this environment; `DESIGN.md` and the installed `taste-design` / `design-md` / `shadcn` skill guidelines were applied without fabricating Stitch MCP previews.
- **Files:**
  - `frontend/src/features/subscriptions/types/subscription.types.ts`
  - `frontend/src/features/subscriptions/components/pricing-card.tsx` (shared across `/pricing` and admin live preview)
  - `frontend/src/features/subscriptions/components/feature-comparison.tsx`
  - `frontend/src/features/subscriptions/components/custom-plan-request-form.tsx`
  - `frontend/src/features/subscriptions/pages/pricing-page.tsx`
  - `frontend/src/features/subscriptions/pages/subscription-page.tsx`
  - `frontend/src/features/platform/subscriptions/components/plan-builder-dialog.tsx` (5-step wizard)
  - `frontend/src/features/platform/pages/subscription-admin-page.tsx`

## 4. Flutter App

- `app/lib/features/subscriptions/data/subscription_model.dart` (`MobileCustomPlanOffer`)
- `app/lib/features/subscriptions/data/subscription_service.dart` (`customOffers`)
- `app/lib/features/subscriptions/presentation/subscription_page.dart` (read-only display of custom plan offers; plan changes remain web-only)

## 5. Verification Results

- `cd backend && npm run check`: **Passed** (Prisma generate + `tsc --noEmit`).
- `cd backend && npm run test:unit`: **Passed** (`36/36`).
- `cd backend && node scripts/test-postgres.mjs test:subscription`: **Passed** (`1/1` suite, 22 migrations applied).
- `cd backend && node scripts/test-postgres.mjs test:entitlements`: **Passed** (`1/1` suite, 22 migrations applied).
- `cd frontend && npm run check && npm test && npm run build`: **Passed** (`tsc`, `9/9` unit tests, Vite build).
- `cd backend && ... node scripts/test-postgres.mjs test:web`: **Passed** (`27/27` Playwright E2E tests in 34.2s with `SUBSCRIPTION_ENFORCEMENT="managed"`).
- `flutter analyze`: **Not run** (`flutter` CLI not installed on host).
