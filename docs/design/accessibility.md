# Cafe POS — Accessibility Guidelines (WCAG 2.2 AA)

- Visible `:focus-visible` `2px` `--ring` outlines across interactive controls.
- Skip link (`.skip-link`) in `index.css` for keyboard navigation.
- Status badges (`StatusBadge`, `AppStatusBadge`) always pair icon + label text alongside semantic color tokens.
- Live status/error regions use `role="status"` and `role="alert"`.
- Touch targets maintain `>= 44px` (`--touch-target-min: 2.75rem`, Flutter `AppSpacing.minTouchTarget: 48`).
