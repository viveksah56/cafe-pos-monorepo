import assert from "node:assert/strict";
import { test } from "node:test";
import { buildPoolConfig } from "@/infrastructure/database/pool.config";
import {
  getRuntimeMetricsSnapshot,
  recordRequestMetric,
  resetRuntimeMetrics,
} from "@/infrastructure/monitoring/metrics";

test("clamps database pool configuration to safe bounds", () => {
  const cfg = buildPoolConfig({ connectionString: "postgresql://localhost/db", max: 500, connectionTimeoutMillis: 100 });
  assert.equal(cfg.max, 100);
  assert.equal(cfg.connectionTimeoutMillis, 500);
  assert.equal(cfg.idleTimeoutMillis, 30_000);
});

test("computes bounded latency percentiles and error counts", () => {
  resetRuntimeMetrics();
  for (const ms of [10, 20, 30, 40, 100]) recordRequestMetric(ms, 200);
  recordRequestMetric(250, 500);
  const snap = getRuntimeMetricsSnapshot();
  assert.equal(snap.totalRequests, 6);
  assert.equal(snap.errorRequests, 1);
  assert.ok(snap.p95Ms >= 100);
});
