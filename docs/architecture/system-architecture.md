# System architecture

| Layer | Implemented |
| --- | --- |
| Web | React 19, Vite, React Router, Tailwind CSS 4 and shadcn Base UI. Axios handles transport, TanStack Query owns server state and Zustand stores shared client state. |
| Mobile | Flutter staff app for Android and iOS with role-scoped navigation, shared HTTP transport and feature services. |
| API | Express 5 and TypeScript in a modular monolith. Zod validates inputs. API paths and payloads are described by OpenAPI. |
| Database | PostgreSQL and Prisma. Business records and server-side sessions use slugs. Transactions protect sales, billing, inventory mutations and idempotent commands. |
| Payment and fiscal integrations | Per-outlet eSewa and Khalti credentials and server-side verification. Fiscal previews and PDFs are generated from saved records. Live CBMS depends on the approved taxpayer setup. |
| Deployment | Vite development proxy or Nginx serves the API and web app from one origin. Docker Compose defines migrations, API, web and PostgreSQL services. |

```mermaid
flowchart LR
  Browser["React browser"] --> Ingress["Vite dev proxy or Nginx"]
  Ingress --> API["Express REST API"]
  Flutter["Flutter staff app"] --> API
  API --> DB[("PostgreSQL")]
  API --> Gateways["eSewa, Khalti and optional CBMS"]
  API --> Documents["Fiscal PDF response"]
```

The API assigns a request reference and verifies the caller's scope before loading resources. An outlet mutation usually checks the staff session, CSRF token and idempotency key, then commits validated state and its command result together. Payment provider HTTP calls use bounded timeouts and verify responses before confirming a tender.

See the [actual file trees](../structure/README.md), [module boundaries](module-boundaries.md), [API contract](../api/openapi.json), and [configuration reference](../security/secrets-management.md). The [scalability roadmap](scalability.md) and [known limitations](../refactoring/known-limitations.md) cover future workers, notification delivery, live synchronization and production infrastructure.
