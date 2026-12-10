import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { environmentSchema } from "@/config/environment.schema";

const prod = {
  DATABASE_URL: "postgresql://localhost/cafe_pos_config_test",
  NODE_ENV: "production",
  PUBLIC_ORIGIN: "https://pos.example.com",
  TRUST_PROXY_HOPS: "1",
  TRUSTED_PROXY_IPS: "192.0.2.10",
  AUTH_TOKEN_SECRET: randomBytes(32).toString("base64url"),
};

test("production rejects unsafe origins, proxy settings, cookies and keys", () => {
  const cases = [
    ["PUBLIC_ORIGIN", { PUBLIC_ORIGIN: "http://pos.example.com" }],
    ["PUBLIC_ORIGIN", { PUBLIC_ORIGIN: "https://localhost" }],
    ["PUBLIC_ORIGIN", { PUBLIC_ORIGIN: "https:pos.example.com" }],
    ["PUBLIC_ORIGIN", { PUBLIC_ORIGIN: "https://name:password@pos.example.com" }],
    ["PUBLIC_ORIGIN", { PUBLIC_ORIGIN: "https://pos.example.com/?" }],
    ["API_PUBLIC_ORIGIN", { API_PUBLIC_ORIGIN: "http://api.example.com" }],
    ["CORS_ALLOWED_ORIGINS", { CORS_ALLOWED_ORIGINS: "*,https://other.example.com/path" }],
    ["TRUSTED_PROXY_IPS", { TRUSTED_PROXY_IPS: "" }],
    ["TRUST_PROXY_HOPS", { TRUST_PROXY_HOPS: "2" }],
    ["COOKIE_SECURE", { COOKIE_SECURE: "false" }],
    ["AUTH_TOKEN_SECRET", { AUTH_TOKEN_SECRET: "" }],
    ["AUTH_TOKEN_SECRET", { AUTH_TOKEN_SECRET: "A".repeat(43) }],
    ["PAYMENT_ENCRYPTION_KEY", { ENABLE_MERCHANT_PAYMENTS: "true" }],
    ["PAYMENT_ENCRYPTION_KEY", { PAYMENT_ENCRYPTION_KEY: "short" }],
    ["PAYMENT_ENCRYPTION_KEY", { PAYMENT_ENCRYPTION_KEY: prod.AUTH_TOKEN_SECRET }],
    ["HTTP_HEADERS_TIMEOUT_MS", { HTTP_HEADERS_TIMEOUT_MS: "30000", HTTP_REQUEST_TIMEOUT_MS: "10000" }],
    ["REQUEST_BODY_LIMIT_BYTES", { REQUEST_BODY_LIMIT_BYTES: "100000000" }],
    ["RATE_LIMIT_LOGIN_IP", { RATE_LIMIT_LOGIN_IP: "0" }],
  ] as const;
  for (const [field, override] of cases) {
    const parsed = environmentSchema.safeParse({ ...prod, ...override });
    assert.equal(parsed.success, false, field);
    if (!parsed.success) assert.ok(parsed.error.issues.some(issue => issue.path[0] === field), field);
  }
});

test("accepts a secure production configuration and preserves development defaults", () => {
  const production = environmentSchema.parse({
    ...prod,
    API_PUBLIC_ORIGIN: "https://api.example.com",
    CORS_ALLOWED_ORIGINS: "https://staff.example.com",
    ENABLE_MERCHANT_PAYMENTS: "true",
    PAYMENT_ENCRYPTION_KEY: randomBytes(32).toString("base64url"),
  });
  assert.equal(production.COOKIE_SECURE, true);
  assert.equal(production.COOKIE_SAME_SITE, "lax");
  assert.deepEqual([...production.CORS_ALLOWED_ORIGINS], ["https://pos.example.com", "https://staff.example.com"]);
  const localConfig = { DATABASE_URL: prod.DATABASE_URL, PUBLIC_ORIGIN: "http://127.0.0.1:5173" };
  const local = environmentSchema.parse(localConfig);
  assert.equal(local.COOKIE_SECURE, false);
  assert.equal(local.TRUST_PROXY_HOPS, 0);
  assert.equal(environmentSchema.safeParse({ ...localConfig, COOKIE_SAME_SITE: "none" }).success, false);
  assert.equal(environmentSchema.parse(prod).ENABLE_MERCHANT_PAYMENTS, false);
});
