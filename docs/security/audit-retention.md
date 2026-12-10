# Audit Retention & Controlled Disposal

- Retention policies are versioned in `audit_retention_policies` (`active_retention_days`, `archive_after_days`, `disposal_enabled`).
- `disposal_enabled` defaults to `false` and must not be enabled until legal retention approval and `OPS-001` backup/restore verification are complete.
- `audit_legal_holds` block disposal (`ACTIVE_LEGAL_HOLD`) when records must be preserved.
- `POST /api/v2/audit/retention/dry-run` evaluates eligibility (`evaluateBusinessRetention`) without modifying or deleting records.
