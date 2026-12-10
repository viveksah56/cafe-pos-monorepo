# Scalable Email Service Configuration

Implemented in `backend/src/modules/mail/` (Monolithic MVC module).

## 1. Supported Providers (`MAIL_PROVIDER`)
- `disabled` (default): Safe no-op; logs `mail.skipped_disabled` with SHA-256 hashed recipient.
- `smtp`: Generic SMTP/STARTTLS or SMTPS (`MAIL_HOST`, `MAIL_PORT`, `MAIL_SECURE`, `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM`).
- `mailtrap`: Mailtrap SMTP sandbox/testing (`sandbox.smtp.mailtrap.io`).
- `google`: Google Workspace SMTP (`smtp.gmail.com`, port `465` with `MAIL_SECURE=true` or `587`).

## 2. Supported Templates & Guarantees
- Templates: `staff_invitation`, `password_reset`, `account_recovery`, `subscription_reminder`, `trial_expiration`, `invoice_notification`, `security_alert`.
- **Idempotency:** Duplicate sends with the same `idempotencyKey` are skipped once `sent` or `skipped_disabled`.
- **Retries:** Up to `3` attempts on transient errors; logs omit email addresses and SMTP credentials.
- **Admin Endpoint:** `GET /api/v2/platform/mail/status` and `POST /api/v2/platform/mail/dispatch` (`platform.manage` permission).
