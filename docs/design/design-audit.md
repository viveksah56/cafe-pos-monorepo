# Cafe POS — UI/UX Design Audit (UI-001)

**Date:** 2026-12-04  
**Scope:** Complete React (`frontend/src/`) and Flutter (`app/lib/`) presentation layers.

## 1. Executive Summary

Cafe POS already used a cohesive Espresso Bar & Ember Terracotta palette (`#16130f` / `#1f1b17` / `#f36330` in dark mode and `#f5f1ec` / `#fffcf8` / `#bc4118` in light mode) built on Tailwind v4, shadcn/Base UI primitives, and Material 3 in Flutter. However, the audit identified the following inconsistencies:

1. **Token Fragmentation:** Semantic status surface tokens (`--status-success-*`, `--status-warning-*`, `--status-danger-*`, `--status-info-*`) and thermal receipt tokens (`--receipt-paper`, `--receipt-ink`, `--receipt-muted`) were missing from `index.css`, causing ad-hoc Tailwind color classes (`text-emerald-500`, `text-amber-500`, `bg-emerald-600/90`) and hardcoded hex values (`#fffdf3`, `#2b2118`, `#614d3f`) in feature components.
2. **Native Select Double Chevron:** `NativeSelect` rendered a duplicate native browser triangle (`▼`) alongside the custom Lucide `ChevronDownIcon` in macOS/Electron webviews even with `appearance: none`.
3. **Missing Standardized Feedback & Data-Display Wrappers:** While `ui/` primitives existed, reusable `StatusBadge`, `LoadingSkeleton`, `EmptyState`, `ErrorState`, `OfflineBanner`, `PermissionDenied`, `PageContainer`, `SectionHeader`, `FilterBar`, `SearchInput`, and `FormSection` components were not consolidated.
4. **Admin Tablist Stretch:** `TabsList` on `SubscriptionAdminPage` stretched vertically at narrower desktop widths without `w-fit`.
5. **Flutter Token Separation:** `cafe_theme.dart` defined light/dark colors inline rather than in a dedicated `design_system/` token + theme + component hierarchy.

## 2. Stitch Availability Note

`StitchMCP` was not connected in this runtime environment. Per UI-001 instructions, no Stitch MCP previews were fabricated; instead, `DESIGN.md` and the installed `taste-design`, `design-md`, and `shadcn` skills were used as the design specification, with real Playwright screenshots captured under `docs/design/previews/`.
