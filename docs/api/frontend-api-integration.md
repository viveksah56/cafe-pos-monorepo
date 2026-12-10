# Frontend API Integration Architecture (API-001)

## Shared Axios Client
All frontend feature API modules share the single Axios instance configured in `frontend/src/lib/api.ts`:
- Base URL resolved from `VITE_API_BASE_URL` (default `/api/v2`, matching Express `v1Routes` mounted on `/api/v1` and `/api/v2`).
- Cookie session authentication (`withCredentials: true`) + CSRF token propagation (`X-CSRF-Token`) + idempotency keys (`Idempotency-Key`) for mutations.
- `AbortSignal` pass-through for all TanStack Query `GET` requests.
- Standardized error extraction via `errorMessage()` and `apiErrorCode()` (`frontend/src/lib/api-error.ts`).

## Modular Feature Layer
- **0 direct `api.*` calls** remain in `frontend/src/features/**/pages/*.tsx` or `frontend/src/features/**/components/*.tsx` (enforced by `frontend/test/api-modules.test.ts`).
- Every domain owns its typed API service under `frontend/src/features/<module>/api/*.api.ts` (including 9 dedicated Platform Admin submodule API files under `frontend/src/features/platform/<submodule>/api/`).
