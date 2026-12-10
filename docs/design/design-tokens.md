# Cafe POS — Design Tokens Reference

## 1. Color Tokens (`frontend/src/design-system/tokens/colors.css`)
- **Canvas & Surfaces:** `--background`, `--card`, `--popover`, `--sidebar`, `--muted`
- **Brand & Accents:** `--primary`, `--primary-foreground`, `--ember`, `--accent`
- **Semantic Status:** `--status-success-{fg,bg,border}`, `--status-warning-{fg,bg,border}`, `--status-danger-{fg,bg,border}`, `--status-info-{fg,bg,border}`
- **Thermal Receipt:** `--receipt-paper`, `--receipt-ink`, `--receipt-muted`

## 2. Typography (`tokens/typography.css`)
- Sans: `"Hanken Grotesk", system-ui, -apple-system, sans-serif`
- Display: `"Space Grotesk", system-ui, sans-serif`
- Mono: `"JetBrains Mono", ui-monospace, monospace` (`tabular-nums` for all NPR currency and metrics)

## 3. Spacing & Effects (`tokens/spacing.css`, `tokens/effects.css`)
- `--radius`: `0.625rem` (`sm`/`md`/`lg`/`xl` derived)
- `--control-height-sm/md/lg`: `2rem` / `2.5rem` / `2.75rem`, `--touch-target-min`: `2.75rem` (44px+)
- `--duration-fast/normal/slow`: `120ms` / `180ms` / `260ms`
