# Self-Service Password Reset & Owner Recovery

- **Self-service reset (`POST /api/v2/auth/forgot-password`, `POST /api/v2/auth/reset-password`):**
  - Always returns a generic acknowledgment to prevent account enumeration.
  - Stores only SHA-256 token hashes (`password_reset_tokens`) with 30-minute expiration, revokes prior unused tokens, consumes atomically, revokes all `staff_sessions`, and preserves enrolled MFA.
- **Owner account recovery (`POST /api/v2/auth/account-recovery`):**
  - Records `account_recovery_requests` (`pending`) for documented ownership verification without bypassing MFA or exposing passwords.
- **Notification delivery (`backend/src/infrastructure/notifications/notification.service.ts`):**
  - Defaults to `unconfiguredNotificationSender` (`NOTIFICATION_PROVIDER_UNCONFIGURED`) so delivery is never fabricated before an approved SMTP/API provider is integrated.
