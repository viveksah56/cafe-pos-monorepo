# AUTH-001 — Privileged account recovery and MFA implementation and verification

Status: `PARTIAL` (self-service password reset, owner recovery requests, RFC 6238 TOTP MFA, encrypted secrets, single-use recovery codes, step-up challenges, and PostgreSQL integration tests implemented and verified; approved email notification provider and privileged recovery policy sign-off remain external prerequisites).

## Implemented & verified

- **Prisma models & migration (`20261204000200_auth_mfa_and_recovery`):** Added `password_reset_tokens`, `user_mfa_methods`, `mfa_recovery_codes`, `auth_challenges`, `account_recovery_requests`, and `mfa_verified_at` / `recent_auth_at` on `staff_sessions`.
- **TOTP & recovery codes:** `totp.service.ts` (Base32, `otpauth://`, ±1 step tolerance, `last_used_time_step` replay protection, encrypted secrets) and `recovery-codes.service.ts` (SHA-256 hashes, atomic consumption).
- **Recovery & step-up:** `recovery.service.ts`, `step-up.service.ts`, and `notification.service.ts` (fail-safe unconfigured sender).
- **Endpoints & OpenAPI:** Wired `/auth/forgot-password`, `/auth/reset-password`, `/auth/account-recovery`, `/auth/mfa/{enroll,activate,disable,recovery-codes/regenerate}`, and `/auth/step-up/{challenge,verify}` in `auth.routes.ts` and `docs/api/openapi.json`.
- **UI:** Added `frontend/src/features/auth/pages/account-security-page.tsx` and `app/lib/features/auth/presentation/mfa_challenge_page.dart`.
- **Tests:** `backend/test/unit/totp-stepup.test.ts` and `backend/test/integration/mfa-recovery.integration.test.ts` pass against PostgreSQL.

## Remaining external prerequisites

- Approved production email/notification provider credentials and delivery qualification.
- Approved privileged recovery policy and mandatory MFA rollout schedule.
