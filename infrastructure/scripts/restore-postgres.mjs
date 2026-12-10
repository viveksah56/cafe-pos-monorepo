import { createDecipheriv, createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const backupFile = process.argv[2];
const targetDb = process.argv[3];
if (!backupFile || !targetDb) {
  console.error("Usage: node restore-postgres.mjs <backup-file> <target-db-name>");
  process.exit(1);
}
if (process.env.NODE_ENV === "production" && process.env.ALLOW_PRODUCTION_RESTORE !== "true") {
  console.error(JSON.stringify({ event: "restore.blocked", error: "Refusing to restore over production without ALLOW_PRODUCTION_RESTORE=true" }));
  process.exit(1);
}

const absFile = path.resolve(backupFile);
const manifestPath = `${absFile}.sha256`;
if (fs.existsSync(manifestPath)) {
  const expected = fs.readFileSync(manifestPath, "utf8").trim().split(/\s+/)[0];
  const actual = createHash("sha256").update(fs.readFileSync(absFile)).digest("hex");
  if (expected !== actual) {
    console.error(JSON.stringify({ event: "restore.failed", error: "SHA-256 checksum mismatch" }));
    process.exit(1);
  }
}

let input;
if (absFile.endsWith(".enc")) {
  const encKeyRaw = process.env.BACKUP_ENCRYPTION_KEY?.trim();
  if (!encKeyRaw) {
    console.error(JSON.stringify({ event: "restore.failed", error: "BACKUP_ENCRYPTION_KEY is required to decrypt .enc backup" }));
    process.exit(1);
  }
  const key = Buffer.from(encKeyRaw, "base64url");
  if (key.length !== 32 || key.toString("base64url") !== encKeyRaw) {
    console.error(JSON.stringify({ event: "restore.failed", error: "BACKUP_ENCRYPTION_KEY must be 32-byte base64url" }));
    process.exit(1);
  }
  const payload = fs.readFileSync(absFile);
  const iv = payload.subarray(0, 12);
  const tag = payload.subarray(12, 28);
  const ciphertext = payload.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  try {
    input = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  } catch {
    console.error(JSON.stringify({ event: "restore.failed", error: "Could not authenticate the encrypted backup" }));
    process.exit(1);
  }
}

const url = new URL(process.env.DATABASE_URL ?? "postgresql://postgres@127.0.0.1:5432/postgres");
const env = {
  ...process.env,
  PGHOST: process.env.TEST_PGADMIN_HOST ?? url.hostname,
  PGPORT: url.port || "5432",
  ...(process.env.TEST_PGADMIN_HOST ? {} : {
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
  }),
};

const res = spawnSync("psql", ["-X", "-v", "ON_ERROR_STOP=1", "--single-transaction", "--dbname", targetDb, "--file", input ? "-" : absFile], {
  env,
  input,
  stdio: ["pipe", "ignore", "pipe"],
  encoding: "utf8",
});
if (res.status !== 0) {
  console.error(JSON.stringify({ event: "restore.failed", error: res.stderr?.trim() || "psql exited non-zero" }));
  process.exit(1);
}
console.log(JSON.stringify({ event: "restore.completed", targetDb, source: absFile }));
