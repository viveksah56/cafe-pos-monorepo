# Cafe POS — Unified Design System

## 1. Architecture

- **React Single Source of Truth:** `frontend/src/design-system/index.css` imports `tokens/colors.css`, `tokens/typography.css`, `tokens/spacing.css`, and `tokens/effects.css`, and is imported at the top of `frontend/src/index.css`.
- **Flutter Single Source of Truth:** `app/lib/core/design_system/` provides `tokens/` (`app_colors.dart`, `app_typography.dart`, `app_spacing.dart`, `app_radius.dart`), `theme/` (`app_theme.dart`, `light_theme.dart`, `dark_theme.dart`), and `components/` (`app_status_badge.dart`, `app_empty_state.dart`, `app_error_state.dart`, `app_loading.dart`).

## 2. Theme Parity

Both React (`:root` / `:root.dark` and `:root.light`) and Flutter (`AppTheme.dark()` and `AppTheme.light()`) share the Espresso Bar & Ember Terracotta palette:
- Dark canvas: `#16130f`, surface: `#1f1b17`, primary accent: `#f36330`.
- Light canvas: `#f5f1ec`, surface: `#fffcf8`, primary accent: `#bc4118`.
