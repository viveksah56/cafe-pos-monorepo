# Audit Archival

- `POST /api/v2/audit/archives` (`createArchiveBatch`) groups `audit_logs` within a date range, computes a deterministic SHA-256 checksum over canonical event IDs, actions, and timestamps, and persists an `audit_archive_batches` manifest.
- `verifyArchiveBatch` confirms checksum integrity before any downstream retention evaluation.
- Off-host encrypted object storage integration remains an external `OPS-001` prerequisite.
