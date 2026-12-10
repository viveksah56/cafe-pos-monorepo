# Cafe POS — Dynamic Subscription Plans and Pricing (SAAS-003)

## 1. Overview

Subscription plans are stored in PostgreSQL and managed dynamically by platform administrators without hardcoded plan names, prices, or feature gates in React, Flutter, or backend authorization logic.

## 2. Plan Types, Lifecycle, and Visibility

- **Plan Types (`PlanType`)**: `free`, `standard`, `enterprise`, `custom`.
- **Lifecycle Status (`PlanStatus`)**: `draft`, `published`, `archived`.
- **Visibility (`PlanVisibility`)**: `public` (shown on `/pricing`), `private` (restricted to assigned businesses via `custom_plan_assignments`).
- **Support Levels**: `community`, `standard`, `priority`, `dedicated`.

## 3. Initial Configurable Seed Plans

Seeded idempotently via `backend/src/modules/subscriptions/plans/seed-default-plans.ts`:

| Plan | Slug | Type | Monthly (NPR) | Quarterly (NPR) | Yearly (NPR) | Outlets | Staff |
|---|---|---|---:|---:|---:|---:|---:|
| Free | `free` | `free` | 0 | 0 | 0 | 1 | 2 |
| Starter | `starter` | `standard` | 999 | 2,799 | 9,990 | 1 | 5 |
| Growth | `growth` | `standard` | 1,999 | 5,499 | 19,990 | 2 | 15 |
| Professional | `professional` | `standard` | 3,499 | 9,599 | 34,990 | 5 | 40 |
| Business | `business` | `standard` | 5,999 | 16,499 | 59,990 | 10 | 100 |
| Enterprise | `enterprise` | `enterprise` | Quote | — | Quote | Unlimited | Unlimited |

Monetary values are stored in integer **paisa** (`amount_minor`, `1 NPR = 100 paisa`).
