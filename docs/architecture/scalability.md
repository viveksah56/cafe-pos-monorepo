# Scaling the modular monolith

Current requests are handled by one Express application against PostgreSQL. The database holds sessions and financial command results, so a restart preserves authorization and checkout state. The React and Flutter clients share the REST contract, and browser query keys include business, user and outlet scope. The API exposes liveness/readiness and logs server errors with a request reference.

Size `DATABASE_POOL_MAX` per API replica and reserve capacity for migrations and administrative work. Use HTTPS ingress. Only configure `TRUST_PROXY_HOPS` when deployment prevents requests that bypass the configured proxy chain. The current rate limiter is process-local and requires a shared store or an ingress limit for a multi-replica public deployment.

Measure query plans and endpoint latency before adding indexes, caches or reporting read models. Scope any cache by business, outlet and authorization where applicable. Add a durable reconciliation workflow for ambiguous gateway requests and a transactional outbox when asynchronous financial events are introduced. Rehearse backup restores before deploying with real payments.
