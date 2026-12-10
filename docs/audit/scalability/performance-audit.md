# Performance and infrastructure

backend/src/infrastructure/database/client.ts defaults to a pool of eight per process. PostgreSQL holds sessions and command results. The process-local limiter is the current shared-state exception. Payment checkout claims protect same-tender concurrency. Bounded provider and application timeouts and graceful shutdown are implemented.

backend/src/modules/platform/platform.repository.ts reads the full tenant directory. Several other views use bounded list caps and large reporting reads can grow with history. There is no production-volume benchmark, query-plan baseline, queue-age target or capacity envelope. Benchmark p95 latency, pool saturation, write conflicts, outlet reports and reconciliation before tuning.

Retain the modular monolith. Use shared ingress rate limits for public scaling; a durable worker could address payment review and subscription renewal. Delay Redis, BullMQ, SSE, object storage and replicas until measured requirements justify them.
