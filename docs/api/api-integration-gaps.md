# API Integration Gaps (API-001)

All web-facing staff, owner, customer, delivery, and platform-admin endpoints are connected through modular `api/*.api.ts` services. Remaining non-UI endpoints are intentionally scoped to:
1. **Device Credential Runtime** (`POST /devices/credentials`, `GET /devices/session`, `POST /devices/credentials/rotate`): used by enrolled POS hardware / Flutter clients rather than browser sessions.
2. **Offline Sync Queue** (`/outlets/:outletSlug/sync/*`): background sync endpoints for offline-first POS terminals.
3. **Signed Checkout Link** (`GET /payments/checkout`): tokenized customer checkout redirect endpoint.
