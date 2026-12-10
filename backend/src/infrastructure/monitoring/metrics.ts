const MAX_SAMPLES = 512;
const latenciesMs: number[] = [];
let totalRequests = 0;
let errorRequests = 0;

export function recordRequestMetric(durationMs: number, statusCode: number) {
  totalRequests += 1;
  if (statusCode >= 500) errorRequests += 1;
  if (latenciesMs.length >= MAX_SAMPLES) latenciesMs.shift();
  latenciesMs.push(Math.max(0, durationMs));
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Number(sorted[idx]!.toFixed(2));
}

export function getRuntimeMetricsSnapshot() {
  const sorted = [...latenciesMs].sort((a, b) => a - b);
  const mem = process.memoryUsage();
  return {
    totalRequests,
    errorRequests,
    p50Ms: percentile(sorted, 50),
    p95Ms: percentile(sorted, 95),
    p99Ms: percentile(sorted, 99),
    rssMb: Number((mem.rss / (1024 * 1024)).toFixed(1)),
    heapUsedMb: Number((mem.heapUsed / (1024 * 1024)).toFixed(1)),
  };
}

export function resetRuntimeMetrics() {
  latenciesMs.length = 0;
  totalRequests = 0;
  errorRequests = 0;
}
