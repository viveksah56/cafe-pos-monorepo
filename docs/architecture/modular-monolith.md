# Modular monolith

One Express process registers the domain routers under `/api/v2`. React and Flutter consume that REST contract. PostgreSQL owns sessions, business records, scope relationships, immutable resource slugs and command results.

A request passes through request context and input parsing, then through the route's session and permission checks. Outlet commands verify membership and persist the command result with the mutation inside a serializable transaction. A repeated key returns the stored result if its inputs match. External gateway calls run outside the transaction, and a verified response drives the later state change.

Use domain-owned operations for cross-domain interactions. For example, orders can call inventory to consume ingredients and billing to return a receipt, while payments invokes billing to check the available balance. The directory split allows code to move inside the process without changing public URLs.

See [module boundaries](module-boundaries.md) and [scaling constraints](scalability.md).
