# Multifactor Authentication & Step-Up

- **TOTP (`backend/src/modules/auth/mfa/totp.service.ts`):** RFC 6238 6-digit HMAC-SHA1 TOTP with 30-second periods, ±1 step tolerance, `last_used_time_step` replay protection, and AES-GCM secret encryption (`sealCredential` / `openCredential`).
- **Recovery Codes (`recovery-codes.service.ts`):** 8 single-use 10-character codes stored exclusively as SHA-256 hashes (`mfa_recovery_codes`) and consumed atomically.
- **Step-Up (`step-up.service.ts`):** Scoped 5-minute `auth_challenges` (`purpose: "step_up"`) requiring TOTP/recovery code when MFA is enrolled, or password verification otherwise, updating `staff_sessions.recent_auth_at`.
