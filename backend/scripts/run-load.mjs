import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";

const db = new URL(process.env.AUTH_TEST_DATABASE_URL ?? "postgresql://invalid/invalid");
if (!["127.0.0.1", "localhost", "[::1]"].includes(db.hostname) ||
    !/^\/cafe_pos_auth_test_\d+$/.test(db.pathname) ||
    process.env.DATABASE_URL !== db.href) {
  throw new Error("Run this command through scripts/test-postgres.mjs against a disposable database.");
}

const web = "http://127.0.0.1:4175";
const api = new URL(process.env.E2E_API_URL ?? "http://127.0.0.1:43891");
if (api.origin + "/" !== api.href || api.protocol !== "http:" ||
    api.hostname !== "127.0.0.1" || !api.port || api.origin === web) {
  throw new Error("Select a distinct HTTP loopback origin for the load-test API.");
}

const fixturePassword = randomBytes(24).toString("base64url");
const fixture = spawn(process.execPath, ["--import=tsx", "test/fixtures/web-server.ts"], {
  env: {
    ...process.env,
    NODE_ENV: "test",
    E2E_WEB_URL: web,
    E2E_API_URL: api.origin,
    E2E_TEST_PASSWORD: fixturePassword,
  },
  stdio: ["inherit", "inherit", "inherit", "ipc"],
});
const stopped = once(fixture, "exit");
const origin = api.origin + "/api/v2";
try {
  const [message] = await Promise.race([
    once(fixture, "message", { signal: AbortSignal.timeout(30_000) }),
    stopped.then(() => { throw new Error("Load-test fixture exited before it was ready."); }),
  ]);
  if (message !== "ready") throw new Error("Unexpected load-test fixture state.");

  for (const scenario of ["baseline", "multitenant"]) {
    const k6 = spawn(process.env.K6_EXECUTABLE || "k6", [
      "run", "--quiet", "--no-color", "--summary-mode=full",
      `../performance/k6/scenarios/${scenario}.js`,
    ], {
      env: {
        ...process.env,
        CAFE_POS_API_ORIGIN: origin,
        CAFE_POS_WEB_ORIGIN: web,
        E2E_TEST_PASSWORD: fixturePassword,
        K6_NO_USAGE_REPORT: "true",
      },
      stdio: "inherit",
    });
    const [status] = await once(k6, "exit");
    if (status !== 0) process.exitCode = 1;
  }
} finally {
  fixture.kill();
  await stopped;
}
