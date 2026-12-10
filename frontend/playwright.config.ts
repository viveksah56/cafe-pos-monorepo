import { fileURLToPath } from "node:url";
import { defineConfig, devices } from "@playwright/test";

const web = new URL(process.env.E2E_WEB_URL ?? "http://127.0.0.1:4175");
const api = new URL(process.env.E2E_API_URL ?? "http://127.0.0.1:4301");
for (const url of [web, api]) {
  if (url.protocol !== "http:" || url.hostname !== "127.0.0.1" || !url.port || url.origin + "/" !== url.href) {
    throw new Error("Use loopback origins with explicit HTTP ports for E2E services.");
  }
}
if (web.origin === api.origin || !process.env.AUTH_TEST_DATABASE_URL || !process.env.E2E_TEST_PASSWORD || !process.env.E2E_AUTH_DIR) {
  throw new Error("Use backend/scripts/test-postgres.mjs test:web to provision an isolated test run.");
}

const chromium = devices["Desktop Chrome"];
export default defineConfig({
  testDir: "./test/e2e",
  outputDir: "./test-results",
  workers: 1,
  retries: 0,
  timeout: 35_000,
  expect: { timeout: 8_000 },
  forbidOnly: !!process.env.CI,
  reporter: [["list"], ["html", { open: "never" }], ["junit", { outputFile: "test-results/junit.xml" }]],
  use: {
    baseURL: web.origin,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  webServer: [
    {
      command: "node --import=tsx test/fixtures/web-server.ts",
      cwd: fileURLToPath(new URL("../backend", import.meta.url)),
      url: api.origin + "/api/v2/health/ready",
      env: { E2E_WEB_URL: web.origin, E2E_API_URL: api.origin },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `npm run preview -- --port ${web.port} --strictPort`,
      url: web.origin + "/sign-in",
      env: { CAFE_POS_API_TARGET: api.origin },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
  projects: [
    { name: "auth-setup", testMatch: /auth\.setup\.ts/, use: { ...chromium, trace: "off", screenshot: "off", video: "off" } },
    { name: "chromium-auth", testMatch: /auth\.spec\.ts/, use: { ...chromium, trace: "off", screenshot: "off", video: "off" } },
    { name: "chromium", dependencies: ["auth-setup"], testIgnore: /auth\.spec\.ts/, use: chromium },
    { name: "tablet", dependencies: ["auth-setup"], testMatch: /workspace\.view\.spec\.ts/, use: { ...chromium, viewport: { width: 820, height: 1180 }, hasTouch: true } },
    { name: "mobile", dependencies: ["auth-setup"], testMatch: /workspace\.view\.spec\.ts/, use: { ...devices["Pixel 7"] } },
    ...(process.env.E2E_CHROMIUM_ONLY === "1" ? [] : [
      { name: "firefox", dependencies: ["auth-setup"], testMatch: /workspace\.view\.spec\.ts/, use: devices["Desktop Firefox"] },
      { name: "webkit", dependencies: ["auth-setup"], testMatch: /workspace\.view\.spec\.ts/, use: devices["Desktop Safari"] },
    ]),
  ],
});
