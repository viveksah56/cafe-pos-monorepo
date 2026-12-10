# Audit Logging

Cafe POS records append-only operational, financial, and security events in `audit_logs`:

- Every record captures `business_slug`, optional `outlet_slug`, actor identity/role, device metadata (`device_type`, `device_os`, `device_browser`, `ip_address`, `request_ref`), action, outcome (`success`, `denied`, `failed`), and target resource identifiers.
- Sensitive fields (`password`, `token`, `secret`, `apiKey`, `authorization`, `cookie`, `pin`, `privateKey`) are redacted via `redactAuditValue` prior to persistence.
- A PostgreSQL `append-only` trigger blocks `UPDATE` and `DELETE` operations on `audit_logs` from the application database role.
