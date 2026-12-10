# Architecture and module boundaries

| Layer | Source evidence and assessment |
| --- | --- |
| Boot | backend/src/app.ts installs request context before its 32 KiB JSON parser and mounts domain routers before not-found and error handlers. server.ts listens separately and handles SIGINT/SIGTERM and Prisma disconnect. The compiled entry point passed loopback startup and readiness. |
| Persistence | backend/src/infrastructure/database/client.ts uses PrismaPg with a bounded pool. transactions.ts retries serializable conflicts. idempotent-command.ts stores the domain result in the same transaction. |
| Backend boundaries | billing/bills/billing.controller.ts, audit/audit.controller.ts and payments/settlements/settlements.controller.ts compose scoped Prisma reads. Extraction is worthwhile where a query becomes complex or reused. Domain services own transactional operations. Provider and fiscal HTTP calls are separated from state transitions. |
| Web | frontend/src/app/router/index.tsx loads feature routes lazily. Pages, feature services and shared shadcn Base UI primitives have separate directories. lib/query-client.ts controls retries and private-cache transitions. Zustand manages local interaction state. |
| Flutter | app/lib/app.dart selects a session-aware workspace, feature folders organize data and presentation, and core/api/cafe_api.dart owns cookies, CSRF and timeouts. Dart parts attach feature API extensions to the single transport. |
| Imports | Static scan of 216 backend and 193 web TypeScript files found no unresolved local imports or runtime cycles. Type-only edges were excluded. Flutter analysis found no issues. |
| File hygiene | Git lists substantial project source and docs as untracked. Legacy routes show staged additions deleted in the worktree. The static dashboard preview is a design reference. No removals or staging took place. |

Keep the modular monolith. Split bulky features or move reads into repositories when doing so improves testing or ownership. Separate environments and clear release controls have higher priority than service decomposition.
