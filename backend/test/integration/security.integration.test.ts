import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { request as httpRequest, type Server } from "node:http";
import { test } from "node:test";
import { readEnvelope } from "../response-fixture.js";

const target = process.env.AUTH_TEST_DATABASE_URL;
if (!target) throw new Error("Set AUTH_TEST_DATABASE_URL to a migrated, disposable local cafe_pos_auth_test database");
const database = new URL(target);
if (!["127.0.0.1", "localhost", "[::1]"].includes(database.hostname) || !/^\/cafe_pos_auth_test(?:_\d+)?$/.test(database.pathname)) {
  throw new Error("This integration test requires a disposable local cafe_pos_auth_test database");
}

const web = "https://pos.example.com";
const staff = "https://staff.example.com";
const host = "api.example.com";
Object.assign(process.env, {
  NODE_ENV: "production", DATABASE_URL: target, PUBLIC_ORIGIN: web,
  API_PUBLIC_ORIGIN: "https://" + host, CORS_ALLOWED_ORIGINS: staff,
  TRUST_PROXY_HOPS: "1", TRUSTED_PROXY_IPS: "127.0.0.1",
  AUTH_TOKEN_SECRET: randomBytes(32).toString("base64url"),
  ENABLE_MERCHANT_PAYMENTS: "false", PAYMENT_ENCRYPTION_KEY: "",
  COOKIE_SECURE: "true", COOKIE_SAME_SITE: "lax",
  REQUEST_BODY_LIMIT_BYTES: "1024", RATE_LIMIT_WINDOW_MS: "60000",
  RATE_LIMIT_MAX_KEYS: "100", RATE_LIMIT_GENERAL: "1200",
  RATE_LIMIT_LOGIN_IP: "4", RATE_LIMIT_LOGIN_ACCOUNT_IP: "2",
});
const { createApp } = await import("@/app");
const { prisma } = await import("@/infrastructure/database/client");

async function listening(server: Server, hostname: string) {
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  return `http://${hostname}:${address.port}/api/v2`;
}

// Use the Node HTTP client because fetch can override Host with the loopback URL.
function send(url: string, init: RequestInit): Promise<Response> {
  return new Promise((resolve, reject) => {
    const req = httpRequest(url, { method: init.method, headers: init.headers as Record<string, string> }, res => {
      const chunks: Buffer[] = [];
      res.on("data", chunk => chunks.push(chunk));
      res.on("error", reject);
      res.on("end", () => {
        const headers = new Headers();
        for (let i = 0; i < res.rawHeaders.length; i += 2) {
          headers.append(res.rawHeaders[i]!, res.rawHeaders[i + 1]!);
        }
        const status = res.statusCode!;
        resolve(new Response(status === 204 ? null : Buffer.concat(chunks), { headers, status }));
      });
    });
    req.on("error", reject);
    req.end(init.body as string | undefined);
  });
}

test("production API enforces trusted HTTPS, scoped CORS, secure sessions and bounded throttling", async t => {
  const logs = t.mock.method(console, "info", () => {});
  const app = createApp();
  const trusted = app.listen(0, "127.0.0.1");
  const untrusted = app.listen(0, "::1");
  t.after(async () => {
    await Promise.all([trusted, untrusted].map(server => new Promise<void>((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve());
    })));
    await prisma.$disconnect();
  });
  const [api, direct] = await Promise.all([listening(trusted, "127.0.0.1"), listening(untrusted, "[::1]")]);
  const edge = { Host: host, "X-Forwarded-Proto": "https", "X-Forwarded-For": "192.0.2.10" };
  const request = (path: string, init: RequestInit = {}) => send(api + path, {
    ...init, headers: { ...edge, ...init.headers },
  });
  const expectCode = async (response: Response, status: number, code: string) => {
    assert.equal(response.status, status);
    assert.equal((await readEnvelope(response)).code, code);
  };
  const post = (path: string, body: object, headers: Record<string, string> = {}) => request(path, {
    method: "POST", body: JSON.stringify(body),
    headers: { Origin: web, "Content-Type": "application/json", ...headers },
  });

  await expectCode(await fetch(direct + "/auth/session", { headers: edge }), 403, "HTTPS_INGRESS_REQUIRED");
  await expectCode(await request("/auth/session", { headers: { "X-Forwarded-For": "192.0.2.5, 127.0.0.1" } }), 403, "HTTPS_INGRESS_REQUIRED");
  await expectCode(await request("/auth/session", { headers: { Host: "wrong.example.com" } }), 403, "HTTPS_INGRESS_REQUIRED");
  await expectCode(await request("/auth/session", { headers: { "X-Forwarded-Proto": "http" } }), 403, "HTTPS_INGRESS_REQUIRED");
  await expectCode(await fetch(api + "/auth/session"), 403, "HTTPS_INGRESS_REQUIRED");
  const health = await fetch(api + "/health/live");
  assert.equal(health.status, 200);
  await readEnvelope(health);

  const preflight = (origin: string) => request("/auth/logout", { method: "OPTIONS", headers: {
    Origin: origin, "Access-Control-Request-Method": "POST",
    "Access-Control-Request-Headers": "Content-Type, X-CSRF-Token, Idempotency-Key",
  } });
  for (const origin of [web, staff]) {
    const response = await preflight(origin);
    assert.equal(response.status, 204);
    assert.equal(response.headers.get("access-control-allow-origin"), origin);
    assert.equal(response.headers.get("access-control-allow-credentials"), "true");
    assert.match(response.headers.get("vary") ?? "", /Origin/);
    assert.match(response.headers.get("strict-transport-security") ?? "", /max-age=31536000/);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.equal(response.headers.get("x-powered-by"), null);
  }
  const rejected = await preflight("https://unapproved.example.com");
  assert.equal(rejected.headers.get("access-control-allow-origin"), null);
  await expectCode(rejected, 403, "ORIGIN_DENIED");

  const password = "PrivatePassword!fixture";
  const email = "sec002-owner@example.test";
  await expectCode(await post("/auth/register", { password: "a".repeat(1500) }), 413, "PAYLOAD_TOO_LARGE");
  const registration = await post("/auth/register", {
    businessName: "Security Cafe", outletName: "Main Cafe", ownerName: "Owner",
    email, password, rememberDevice: true,
  });
  assert.equal(registration.status, 201);
  const { data: session } = await readEnvelope<{ csrfToken: string; expiresAt: string }>(registration);
  const cookie = registration.headers.get("set-cookie") ?? "";
  for (const attribute of [/(?:^|; )HttpOnly(?:;|$)/, /; Secure(?:;|$)/, /; SameSite=Lax(?:;|$)/,
    /; Path=\/(?:;|$)/, /; Max-Age=28800(?:;|$)/, /; Expires=/]) assert.match(cookie, attribute);
  assert.doesNotMatch(cookie, /; Domain=/i);
  assert.ok(Date.parse(session.expiresAt) - Date.now() > 7 * 3600000);
  const credential = cookie.split(";")[0]!;
  const inspectSession = () => request("/auth/session?token=private-query-token", { headers: {
    Origin: staff, Cookie: credential, Authorization: "Bearer private-auth-header",
  } });
  const active = await inspectSession();
  assert.equal(active.status, 200);
  assert.equal(active.headers.get("access-control-allow-origin"), staff);
  await readEnvelope(active);
  const logout = (headers: Record<string, string>) => request("/auth/logout", {
    method: "POST", headers: { Cookie: credential, ...headers },
  });
  await expectCode(await logout({}), 403, "ORIGIN_DENIED");
  await expectCode(await logout({ Origin: web }), 403, "CSRF_INVALID");
  await expectCode(await logout({ Origin: web, "X-CSRF-Token": "invalid-token" }), 403, "CSRF_INVALID");
  const loggedOut = await logout({ Origin: staff, "X-CSRF-Token": session.csrfToken });
  assert.equal(loggedOut.status, 204);
  assert.match(loggedOut.headers.get("set-cookie") ?? "", /Expires=Thu, 01 Jan 1970/);
  assert.equal((await inspectSession()).status, 401);

  const login = (identifier: string, ip = "192.0.2.10", value = "wrong-password") =>
    post("/auth/login", { identifier, password: value }, { "X-Forwarded-For": ip });
  const results = await Promise.all([login(email), login(email.toUpperCase()), login(email)]);
  for (const failure of results.filter(result => result.status === 401)) await readEnvelope(failure);
  assert.deepEqual(results.map(result => result.status).sort(), [401, 401, 429]);
  const limited = results.find(result => result.status === 429)!;
  assert.ok(Number(limited.headers.get("Retry-After")) > 0);
  await expectCode(limited, 429, "SIGN_IN_ACCOUNT_LIMIT");
  assert.equal((await login("different@example.test")).status, 401);
  await expectCode(await login("other@example.test"), 429, "SIGN_IN_LIMIT");
  const relogin = await login(email, "192.0.2.33", password);
  assert.equal(relogin.status, 200);
  await readEnvelope(relogin);
  const transientCookie = relogin.headers.get("set-cookie")!.split(";")[0]!;
  await prisma.staff_sessions.updateMany({ data: { expires_at: new Date(0) } });
  assert.equal((await request("/auth/session", { headers: { Cookie: transientCookie } })).status, 401);

  const logged = logs.mock.calls.map(call => call.arguments.join(" ")).join("\n");
  assert.match(logged, /http\.request/);
  assert.match(logged, /"route":"\/session"/);
  for (const secret of [password, credential, session.csrfToken, email, "private-query-token", "private-auth-header"]) {
    assert.ok(!logged.includes(secret));
  }

  const addresses = Array.from({ length: 100 }, (_, i) => "198.51.100." + (i + 1));
  const fullStore = await Promise.all(addresses.map(ip => request("/unmatched", { headers: { "X-Forwarded-For": ip } })));
  assert.ok(fullStore.some(response => response.status === 429));
  await Promise.all(fullStore.map(response => response.arrayBuffer()));
  await expectCode(await request("/unmatched", { headers: { "X-Forwarded-For": "203.0.113.2" } }), 429, "RATE_LIMIT_EXCEEDED");
  assert.equal((await request("/unmatched")).status, 404, "active clients keep their counters when the store fills");
});
