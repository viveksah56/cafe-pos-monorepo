import { createCipheriv, createHash, randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error(JSON.stringify({ event: "backup.failed", error: "DATABASE_URL is required" }));
  process.exit(1);
}

const backupDir = path.resolve(process.env.BACKUP_DIR ?? "./backups");
const retentionDays = Math.max(1, Number(process.env.BACKUP_RETENTION_DAYS ?? 30));
const encKeyRaw = process.env.BACKUP_ENCRYPTION_KEY?.trim() || undefined;
const pgHostOverride = process.env.TEST_PGADMIN_HOST;
const key = encKeyRaw ? Buffer.from(encKeyRaw, "base64url") : undefined;
if (key && (key.length !== 32 || key.toString("base64url") !== encKeyRaw)) {
  console.error(JSON.stringify({ event: "backup.failed", error: "BACKUP_ENCRYPTION_KEY must be 32-byte base64url" }));
  process.exit(1);
}

fs.mkdirSync(backupDir, { recursive: true, mode: 0o700 });

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const filename = `cafepos-${stamp}-${randomBytes(4).toString("hex")}.sql`;
const url = new URL(databaseUrl);
const env = {
  ...process.env,
  PGHOST: pgHostOverride ?? url.hostname,
  PGPORT: url.port || "5432",
  PGUSER: decodeURIComponent(url.username),
  PGPASSWORD: decodeURIComponent(url.password),
};

const stagingDir = fs.mkdtempSync(path.join(backupDir, ".cafepos-"));
const rawDumpPath = path.join(stagingDir, filename);
const finalPath = path.join(backupDir, key ? `${filename}.enc` : filename);
const manifestPath = `${finalPath}.sha256`;
let sha256;
try {
  fs.writeFileSync(rawDumpPath, "", { mode: 0o600 });
  const dump = spawnSync("pg_dump", ["--no-owner", "--no-privileges", "--format=plain", "--file", rawDumpPath, url.pathname.slice(1)], {
    env,
    encoding: "utf8",
  });
  if (dump.status !== 0) {
    throw new Error(dump.stderr?.trim() || "pg_dump exited non-zero");
  }
  let stagedBackup = rawDumpPath;
  if (key) {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    const ciphertext = Buffer.concat([cipher.update(fs.readFileSync(rawDumpPath)), cipher.final()]);
    stagedBackup = `${rawDumpPath}.enc`;
    fs.writeFileSync(stagedBackup, Buffer.concat([iv, cipher.getAuthTag(), ciphertext]), { mode: 0o600 });
  }
  sha256 = createHash("sha256").update(fs.readFileSync(stagedBackup)).digest("hex");
  const stagedManifest = `${stagedBackup}.sha256`;
  fs.writeFileSync(stagedManifest, `${sha256}  ${path.basename(finalPath)}\n`, { mode: 0o600 });
  fs.renameSync(stagedManifest, manifestPath);
  fs.renameSync(stagedBackup, finalPath);
} catch (error) {
  console.error(JSON.stringify({ event: "backup.failed", error: error.message }));
  process.exitCode = 1;
} finally {
  fs.rmSync(stagingDir, { recursive: true, force: true });
}
if (process.exitCode) process.exit(process.exitCode);

// Prune expired backups beyond retentionDays
const cutoffMs = Date.now() - retentionDays * 86_400_000;
let pruned = 0;
for (const entry of fs.readdirSync(backupDir)) {
  if (!entry.startsWith("cafepos-")) continue;
  const full = path.join(backupDir, entry);
  if (fs.statSync(full).mtimeMs < cutoffMs) {
    fs.unlinkSync(full);
    pruned++;
  }
}

console.log(JSON.stringify({
  event: "backup.completed",
  file: finalPath,
  manifest: manifestPath,
  sha256,
  encrypted: Boolean(key),
  retentionDays,
  pruned,
}));
