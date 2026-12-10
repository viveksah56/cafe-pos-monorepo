# Repository validation

| Component | Verified locally |
| --- | --- |
| Backend | Prisma validation and generation, strict TypeScript check, production build, seven unit tests, and four integration suites using separate disposable PostgreSQL databases |
| PostgreSQL | All 16 migrations applied in clean test databases. Local migration status was current and Prisma reported zero schema drift. |
| React | TypeScript check, Vite production build, and three API tests |
| Flutter | Locked package resolution, Dart formatting, analyzer, twelve tests, and Flutter asset bundle build |
| Repository and contract | TypeScript and Dart runtime import graphs, documentation links, the 121 mounted HTTP operations, and Compose and CI YAML syntax |

The suites cover staff and tenant boundaries, checkout and settlement, idempotency, audit, and fiscal PDF transport. Provider responses were mocked. Android and iOS packaging were unavailable because the native SDKs were unavailable. The Docker CLI was unavailable, and hosted CI, live gateways, live CBMS and physical printing were outside this run.
