import assert from "node:assert/strict";
import test from "node:test";
import { RedisRateLimitStore } from "@/middleware/rate-limit.middleware";

test("RedisRateLimitStore falls back to BoundedStore when Redis is unreachable and failClosed=false", async () => {
  const store = new RedisRateLimitStore("test-fallback", "redis://127.0.0.1:63999", false);
  store.init({ windowMs: 60_000 });
  const first = await store.increment("client-1");
  assert.equal(first.totalHits, 1);
  const second = await store.increment("client-1");
  assert.equal(second.totalHits, 2);
});

test("RedisRateLimitStore fails closed when Redis is unreachable and failClosed=true", async () => {
  const store = new RedisRateLimitStore("test-closed", "redis://127.0.0.1:63999", true);
  store.init({ windowMs: 60_000 });
  const result = await store.increment("client-2");
  assert.equal(result.totalHits, Number.MAX_SAFE_INTEGER);
});
