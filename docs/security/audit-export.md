# Secure Audit Exports

- `POST /api/v2/audit/exports` creates a scoped CSV or JSON export (`reports.export` permission required, enforced per business and permitted outlets).
- CSV exports sanitize leading `=`, `+`, `-`, `@`, and whitespace characters to prevent formula injection.
- Metadata fields are redacted before export, and export jobs expire after 24 hours (`410 AUDIT_EXPORT_EXPIRED` on `GET /api/v2/audit/exports/:exportSlug/download`).
- Both export creation (`audit.export.created`) and download (`audit.export.downloaded`) are recorded in `audit_logs`.
