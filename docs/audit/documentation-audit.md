# Existing documentation discrepancies

| Existing document | Finding | Source comparison |
| --- | --- | --- |
| README.md | Refers to marker families as the way to find delivered operations. The audited contract now contains mounted operations, including previously omitted ones with no such legacy marker. | docs/api/openapi.json and backend/src/routes/v1.routes.ts. |
| docs/build-plan-and-role-dashboards.md | Planned paths are not launch routes. Its planning table is explicitly aspirational. | frontend/src/app/router/routes.ts, workspace-access.ts, and live preset grants in backend/src/modules/access-control/roles.ts. |
| docs/billing.md | Describes Fonepay and NEPALPAY as disabled adapters/placeholders. There are reserved identifiers, with no registered adapter code. | backend/src/modules/payments/gateways/gateway.registry.ts and payments.constants.ts. |
| docs/security/secrets-management.md | Documents expected HTTPS, secret separation and templates. Startup validation still allows an HTTP production public origin and optional auth secret. | backend/src/config/env.ts. |
| docs/deployment/docker.md and production.md | Explain deployment and backup expectations. They are guides, with no current Docker execution, hosted CI or restore evidence. | docker-compose.yml, .github/workflows/checks.yml and verification run. |
| docs/mobile/android.md | Explains release signing steps but the repository's current Android release selects the debug signing config. | app/android/app/build.gradle.kts. |
| docs/structure/*.md, docs/refactoring/* | Existing trees and validation are historical snapshots. This audit generated a separate current tree, reran checks and did not rewrite prior reports. | Current filesystem and this audit's verification. |
| docs/preview/cafe-pos-role-dashboards.html and root product specification | Design/proposed scenarios. Neither is an executable backend or evidence of complete product scope. | React router, source features and module matrix. |

No existing documentation outside docs/audit was changed. See the [current source tree](architecture/current-folder-structure.md) and [contract matrix](integration/endpoint-consumer-matrix.md).
