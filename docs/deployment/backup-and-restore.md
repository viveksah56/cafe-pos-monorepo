# PostgreSQL Backup & Restoration Guide

## 1. Automated Encrypted Backup (`infrastructure/scripts/backup-postgres.mjs`)
- Runs `pg_dump --no-owner --no-privileges --format=plain`.
- Encrypts dump with **AES-256-GCM** (`.enc`) when `BACKUP_ENCRYPTION_KEY` (32-byte base64url) is set.
- Writes a `.sha256` integrity manifest alongside the backup file.
- Prunes backups older than `BACKUP_RETENTION_DAYS` (default `30`).
- Emits structured JSON (`backup.completed` or `backup.failed`).

```bash
DATABASE_URL=postgresql://... BACKUP_DIR=/var/backups/cafepos BACKUP_ENCRYPTION_KEY=<43-char-key> \
  node infrastructure/scripts/backup-postgres.mjs
```

## 2. Verified Restoration (`infrastructure/scripts/restore-postgres.mjs`)
- Verifies `.sha256` checksum before decrypting or restoring.
- Refuses to run when `NODE_ENV=production` unless `ALLOW_PRODUCTION_RESTORE=true` is explicitly set.

```bash
DATABASE_URL=postgresql://... BACKUP_ENCRYPTION_KEY=<43-char-key> \
  node infrastructure/scripts/restore-postgres.mjs /var/backups/cafepos/cafepos-<stamp>.sql.enc <target-db>
```

## 3. Local Verification Evidence
- Tested against disposable local PostgreSQL databases (`createdb` -> `pg_dump` -> AES-256-GCM `.enc` + `.sha256` -> `restore-postgres.mjs` -> row verification -> `dropdb`): **Passed**.
- Hosted off-host storage & staging restore rehearsal remain externally gated (`OPS-001`).
