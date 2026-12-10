# Cafe POS — Plan Versioning & Immutability (SAAS-003)

## 1. Immutable Published Versions

- `subscription_plan_versions` stores `version`, `trial_days`, `grace_days`, `is_published`, and `notes`.
- Once a plan version is published, its `subscription_plan_prices`, `subscription_plan_features`, and `subscription_plan_limits` rows are never mutated in-place.
- Updating commercial terms on a published plan calls `POST /api/v2/platform/subscription-plans/:planSlug/versions` (`publishPlanVersion`), which increments `version` and creates a new `subscription_plan_versions` row.
- Existing `business_subscriptions` remain bound to their contracted `price_slug` (and version) until an authorized plan change or renewal migration.

## 2. Lifecycle Transitions

- `POST /platform/subscription-plans/:planSlug/publish` → sets `status = "published"`, `active = true`, marks latest version `is_published = true`.
- `POST /platform/subscription-plans/:planSlug/unpublish` → sets `status = "draft"`, `active = false`.
- `POST /platform/subscription-plans/:planSlug/archive` → sets `status = "archived"`, `active = false`.
- `POST /platform/subscription-plans/:planSlug/duplicate` → clones metadata and latest version into a new `draft` plan.
- `GET /platform/subscription-plans/:planSlug/preview` → returns draft or published plan data for live `<PricingCard isPreview />` rendering without publishing.
