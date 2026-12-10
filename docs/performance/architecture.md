# Performance Architecture & Connection Pooling

- **Prisma + `pg` Pool (`backend/src/infrastructure/database/pool.config.ts`, `client.ts`):**
  - Reuses a single `PrismaClient` + `PrismaPg` pool per Node.js process (`max` clamped `1..100` via `DATABASE_POOL_MAX`, `connectionTimeoutMillis: 3000`, `idleTimeoutMillis: 30000`).
  - Budget example: with PostgreSQL `max_connections = 100` and 20 reserved operational connections, 4 API replicas × 15 connections + 20 worker connections = 80.
- **Bounded Queries (`backend/src/modules/platform/platform.repository.ts`):**
  - `readPlatformOverview` bounds the tenant directory query (`take: 1..200`, default `100`) with deterministic `(name, slug)` cursor tie-breaking.
- **Runtime Metrics (`backend/src/infrastructure/monitoring/metrics.ts`):**
  - Tracks bounded-window p50/p95/p99 latency, error counts, and Node.js RSS/heap usage without tenant/customer PII labels.
