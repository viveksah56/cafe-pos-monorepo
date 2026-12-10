import assert from "node:assert/strict";
import type { APIRequestContext } from "@playwright/test";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

export const roles = ["owner", "cashier", "server", "manager", "barista", "stock", "finance", "admin", "remote", "trial"] as const;
export type Role = typeof roles[number];
export const roleEmail = (role: Role) => role + "@example.test";
export const authState = (role: Role) => join(process.env.E2E_AUTH_DIR!, role + ".json");
export const patan = "outlet-web-patan";
export const thamel = "outlet-web-thamel";
export const remote = "outlet-web-lalitpur";
export const trial = "outlet-web-kirtipur";
export const testOrigin = new URL(process.env.E2E_WEB_URL ?? "http://127.0.0.1:4175").origin;

export async function api<T>(request: APIRequestContext, path: string, status: number, method = "GET", body?: unknown, key = randomUUID()) {
  const headers: Record<string, string> = { Origin: testOrigin };
  if (!["GET", "HEAD"].includes(method)) {
    const session = await request.get("/api/v2/auth/session");
    assert.ok(session.ok(), "An authenticated browser state is required.");
    headers["X-CSRF-Token"] = (await session.json()).data.csrfToken;
    headers["Idempotency-Key"] = key;
  }
  const response = await request.fetch("/api/v2" + path, { method, headers, data: body });
  assert.equal(response.status(), status, `${method} ${path}`);
  if (status === 204) return null as T;
  const result = await response.json();
  assert.deepEqual(Object.keys(result).sort(), ["data", "meta", "status"]);
  assert.equal(result.meta.requestId, response.headers()["x-request-id"]);
  assert.equal(result.status.success, response.ok());
  return result.data as T;
}
