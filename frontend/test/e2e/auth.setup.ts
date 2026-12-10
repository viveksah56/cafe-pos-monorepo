import { test, expect, request } from "@playwright/test";
import { mkdir, chmod } from "node:fs/promises";
import { dirname } from "node:path";
import { roles, roleEmail, authState, testOrigin } from "../fixtures/auth.fixture";

test("create fixture-only cookie storage", async () => {
  await mkdir(dirname(authState("owner")), { recursive: true, mode: 0o700 });
  for (const role of roles) {
    const context = await request.newContext({ baseURL: testOrigin });
    try {
      const response = await context.post("/api/v2/auth/login", {
        headers: { Origin: testOrigin },
        data: { identifier: roleEmail(role), password: process.env.E2E_TEST_PASSWORD, rememberDevice: false },
        maxRedirects: 0,
      }).catch(() => { throw new Error(`Unable to reach fixture sign-in for ${role}.`); });
      expect(response.status(), `fixture sign-in for ${role}`).toBe(200);
      await context.storageState({ path: authState(role) });
      await chmod(authState(role), 0o600);
    } finally { await context.dispose(); }
  }
});
