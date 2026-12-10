import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";

test("HTTP errors use the API envelope and request reference", async () => {
  process.env.DATABASE_URL ??= "postgresql://localhost/cafe_pos_http_test";
  process.env.PUBLIC_ORIGIN ??= "http://localhost";
  process.env.ENABLE_LEGACY_API_V1 = "true";
  const { createApp } = await import("@/app");
  const server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const base = `http://127.0.0.1:${address.port}/api/v2`;
    const cases = [
      { path: "/missing", status: 404, code: "NOT_FOUND" },
      { path: "/auth/login", status: 400, code: "INVALID_JSON", body: "{" },
      { path: "/auth/login", status: 413, code: "PAYLOAD_TOO_LARGE", body: JSON.stringify({ large: "x".repeat(33_000) }) },
    ];
    for (const { path, status, code, body } of cases) {
      const init = body ? { method: "POST", headers: { "Content-Type": "application/json" }, body } : undefined;
      const response = await fetch(base + path, init);
      assert.equal(response.status, status);
      assert.match(response.headers.get("content-type") ?? "", /^application\/json/);
      const problem = await response.json();
      assert.equal(problem.status.code, code);
      assert.equal(problem.meta.requestId, response.headers.get("X-Request-Ref"));
      assert.match(problem.meta.requestId, /^req-[a-f0-9-]{36}$/);
      assert.deepEqual(Object.keys(problem).sort(), ["data", "meta", "status"]);
      assert.equal(problem.status.success, false);
      assert.equal(problem.data, null);
    }

    const ready = await fetch(base + "/health/live");
    const { readEnvelope } = await import("../response-fixture.js");
    assert.equal((await readEnvelope<{ status: string }>(ready)).data.status, "ok");
    const legacy = await fetch(base.replace("/api/v2", "/api/v1") + "/health/live");
    assert.deepEqual(Object.keys(await legacy.json()), ["data"]);
    const oldError = await fetch(base.replace("/api/v2", "/api/v1") + "/missing");
    assert.match(oldError.headers.get("content-type") ?? "", /^application\/problem\+json/);
    assert.equal((await oldError.json()).code, "NOT_FOUND");
    const head = await fetch(base + "/health/live", { method: "HEAD" });
    assert.equal(await head.text(), "");
    const unsupported = await fetch(base + "/auth/login", { method: "POST", body: "plain text" });
    assert.equal(unsupported.status, 415);
    assert.equal((await readEnvelope(unsupported)).code, "UNSUPPORTED_MEDIA_TYPE");
    let limited: Response | undefined;
    for (let attempt = 0; attempt < 16; attempt++) {
      const response: Response = await fetch(base + "/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: process.env.PUBLIC_ORIGIN! },
        body: "{}",
      });
      if (response.status === 429) { limited = response; break; }
      assert.equal(response.status, 400);
      await readEnvelope(response);
    }
    assert.ok(limited);
    assert.equal((await readEnvelope(limited)).code, "SIGN_IN_LIMIT");
    assert.ok(limited.headers.get("Retry-After"));
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});

test("global error normalization preserves typed errors and hides database details", async () => {
  const { AppError, normalizeError } = await import("@/error/index");
  const { Prisma } = await import("@/prisma/generated/client");
  const known = new AppError(403, "PERMISSION_DENIED", "You do not have permission to perform this action");
  assert.equal(normalizeError(known), known);

  const cases = [
    ["P2002", 409, "CONFLICT"],
    ["P2003", 409, "RELATION_CONFLICT"],
    ["P2025", 404, "NOT_FOUND"],
    ["P2034", 409, "WRITE_CONFLICT"],
    ["P2024", 503, "DATABASE_UNAVAILABLE"],
    ["P2022", 500, "INTERNAL_ERROR"],
  ] as const;
  for (const [code, status, publicCode] of cases) {
    const error = new Prisma.PrismaClientKnownRequestError("private database detail", {
      code, clientVersion: "test", meta: { field: "private_column" },
    });
    const problem = normalizeError(error);
    assert.equal(problem.status, status);
    assert.equal(problem.code, publicCode);
    assert.doesNotMatch(problem.title, /private/);
  }
});
