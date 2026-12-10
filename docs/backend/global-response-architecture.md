# Backend response architecture

Controllers use the typed `respond` utility for JSON successes. The Express error handler normalizes failures through the same utility. Request context precedes JSON parsing and allocates the response ID. Keep Express types in the HTTP layer. Services and idempotency records continue to hold domain payloads.

The migration adds no database schema changes. Replayed commands return their existing payload through the same controller and therefore retain the operation's HTTP status and application code. Legacy compatibility shares routing, authorization, persistence and services with v2.
