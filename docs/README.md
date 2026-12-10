# Cafe Pos Build Documentation

Build a café point of sale for real counter service, dine-in tables, QR ordering, pickup, delivery, and multi-outlet operations. The selected stack is **Vite with React and TypeScript**, **Node.js with Express**, and **PostgreSQL**. This directory describes the running application, its interfaces, and the operational checks required for deployment.

## Current release: modular monolith across all three applications

- [Exact repository and application file trees](structure/README.md)
- [Module boundaries and error handling](architecture/module-boundaries.md)
- [Merchant-owned payment architecture](payments/architecture.md)
- [Flutter architecture](mobile/feature-architecture.md)
- [Scalability roadmap](architecture/scalability.md)
- [Migration and repository review](refactoring/code-review.md)
- [Backend, React, and Flutter phase changes](refactoring/implementation-phases.md)

The existing product and build-plan documents include future capabilities; use the current release notes and actual file trees to distinguish delivered files from proposals.

## Implementation guides

| Area | Guides |
| --- | --- |
| Architecture | [System](architecture/system-architecture.md), [modular monolith](architecture/modular-monolith.md), [tenancy](architecture/multitenancy.md) |
| API and backend | [OpenAPI](api/openapi.json), [backend setup](backend/setup.md), [authentication](backend/authentication.md), [errors](backend/error-handling.md) |
| Clients | [Frontend setup](frontend/setup.md), [state management](frontend/state-management.md), [Flutter setup](mobile/setup.md), [Android](mobile/android.md), [iOS](mobile/ios.md) |
| Database and security | [Relationships](database/relationships.md), [migrations](database/migrations.md), [tenant isolation](security/tenant-isolation.md), [secrets](security/secrets-management.md) |
| Payments | [Configuration](payments/merchant-configuration.md), [eSewa](payments/esewa.md), [Khalti](payments/khalti.md), [Fonepay](payments/fonepay.md), [NEPALPAY](payments/nepalpay.md) |
| Delivery | [Docker](deployment/docker.md), [production](deployment/production.md), [validation](refactoring/validation-results.md), [remaining work](refactoring/known-limitations.md) |
| Audit & QA | [Audit index](audit/README.md), [final audit report](audit/final-audit-report.md), [production readiness](audit/production-readiness.md), [issue tracker](audit/issue-tracker.md) |

## Where to start

| Document | Use it for |
| --- | --- |
| [Payments and billing](billing.md) | Split bills, payments and refunds, settlements, eSewa settings, and CBMS workflow. |
| [Local operations](local-operations.md) | Delivered features, role workspaces, operating procedures, API paths, and production gaps. |
| [Local counter pilot](counter-pilot.md) | What works, seeded accounts, operating steps, delivered API and remaining scope. |
| [Product specification](../CAFE_POS_DEVELOPMENT_SPEC.md) | The product scope, 21 modules, roles, permissions, operating procedures, and feature references. |
| [Architecture and repository structure](architecture/system-architecture.md) | Application boundaries, folder structure, configuration, local setup, deployment and security. |
| [Frontend design](frontend/feature-architecture.md) | Navigation, screen wireframes, responsive rules, interactions, state management, and accessibility. |
| [PostgreSQL and domain design](database/schema.md) | Tables, keys, states, transaction boundaries, inventory, invoices, payments and audit. |
| [API guide](api/README.md) | Authentication, mounted endpoint families, wire examples, error handling and workflows. |
| [OpenAPI contract](api/openapi.json) | Machine-readable API for documentation, client typing, and contract tests. |
| [Implementation and operations](delivery-and-testing.md) | Build milestones, realistic acceptance tests, pilot setup, staff procedures, and recovery runbooks. |
| [Build plan and role dashboards](build-plan-and-role-dashboards.md) | Role and outlet design notes. Use the local operations guide for available screens. |

## Working cash-counter pilot

An authorized cashier at one outlet opens a drawer and enters one customized drink and one food item. Express prices the order, dispatches each item once to its station, records confirmed cash, and issues a local receipt that can be reprinted under the same number. The bar and kitchen work their tickets. At close, the system records the physical count and the reason for any variance.

The initial scope includes a countertop register, a bar station, and a food station. Table QR, provider payments, delivery, stock, and additional outlets build on the same order, invoice, tender, and preparation records. Live payment providers and fiscal activation are configured per outlet after merchant and taxpayer requirements are established.
