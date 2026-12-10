import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const url = new URL(process.env.AUTH_TEST_DATABASE_URL ?? "postgresql://invalid/invalid");
if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) || !/^\/cafe_pos_auth_test_\d+$/.test(url.pathname)) {
  throw new Error("Run this command through scripts/test-postgres.mjs against a disposable database.");
}
const modes = { debug: "--debug", ui: "--ui" };
const mode = process.env.E2E_PLAYWRIGHT_MODE;
if (mode && !Object.hasOwn(modes, mode)) throw new Error("Use debug or ui as the Playwright mode.");
const args = mode ? [modes[mode]] : [];
const authDir = mkdtempSync(join(tmpdir(), "cafe-pos-web-auth-"));
try {
  const env = { ...process.env, E2E_AUTH_DIR: authDir, E2E_TEST_PASSWORD: randomBytes(24).toString("base64url"), NODE_ENV: "test" };
  const result = spawnSync("npm", ["--prefix", "../frontend", "run", "test:e2e", "--", ...args, ...process.argv.slice(2)], { env, stdio: "inherit" });
  process.exitCode = result.status ?? 1;
} finally {
  rmSync(authDir, { recursive: true, force: true });
}
