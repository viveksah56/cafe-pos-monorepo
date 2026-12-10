# Staging Qualification Checklist (`LAUNCH-001`)

## 1. Hosted 24-Step Cash POS Verification
Execute against the live staging URL using staging test accounts (never production):
1. Platform administrator login (`POST /api/v2/auth/login`)
2. Business creation
3. Outlet creation (`NPR`, approved tax settings)
4. Staff invitation and acceptance (`/accept-invitation`)
5. Product, variant, modifier & station configuration
6. Opening cash register drawer
7. Dine-in order creation
8. Kitchen ticket generation
9. Additional order items / rounds
10. Kitchen preparation & handoff (`prep-page` -> `expo-page`)
11. Bill creation
12. Split bills
13. Partial cash payments
14. Full cash payment
15. Browser receipt generation & reprint
16. Authorized cash refund
17. Inventory consumption & stock adjustment
18. Loyalty award & redemption (verifying idempotency)
19. Delivery & COD collection
20. Register closing & daybook variance check
21. Financial reports & CSV export
22. Audit logs verification
23. Cross-tenant & cross-outlet isolation check
24. Session expiration & logout

## 2. Hosted Browser Matrix
Run `frontend/test/e2e/` against the staging origin (`E2E_WEB_URL=https://<staging-host>`):
- Chromium, Firefox, WebKit
- Desktop (`1440×980`), Tablet (`820×1180`), Mobile (`390×844`, `Pixel 7`)
- Day shift (light) and Night shift (dark) themes
- Guest QR menu & tracking (`/guest/menu`, `/guest/track`)
- Browser receipt print layout (`@media print`)
