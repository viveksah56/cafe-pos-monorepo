# API Integration Coverage Report (API-001)

- **Total registered Express routes (`/api/v2`, also mounted on `/api/v1`)**: `231` across `27` backend modules.
- **Frontend modular API files**: `32` (`21` existing + `11` newly extracted for `customers`, `delivery`, and `platform/{dashboard,businesses,directory,finance,integrations,operations,security,settings,support}` + `auth.api.ts` MFA methods).
- **Direct `api.*` calls remaining in `pages/` or `components/`**: `0` (verified by `frontend/test/api-modules.test.ts`).

## Non-Frontend / Device / Guest-Token Endpoints (Excluded from Staff Web UI)
- `devices`: `POST /api/v2/devices/credentials`, `GET /api/v2/devices/session`, `POST /api/v2/devices/credentials/rotate` (device bearer runtime).
- `payments`: `GET /api/v2/payments/checkout` (signed checkout token link).
- `synchronization`: `POST /sync/operations`, `GET /sync/conflicts`, `POST /sync/conflicts/:slug/resolve` (offline sync engine).
