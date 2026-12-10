# Dependency-aware implementation roadmap

This audit does not authorize implementation. See each linked task ID in the [backlog](remaining-tasks.md) for exact files, symbols, API/database/client effects, and acceptance tests.

| Phase | Objective and task IDs | Expected changes and completion |
| --- | --- | --- |
| 1. Finance and security prerequisites | FIN-001, FIN-002, SEC-001, SEC-002 | Adjust tenant/outlet validators, pricing, receipt/fiscal snapshots as agreed, and the lockfile/environment schema. Add regression fixtures. Historical account review and fiscal rules gate changes. Complete when approved currency and tax math agree and release dependencies/configuration are qualified. |
| 2. Staging and recovery | OPS-001, PAY-001 | Add staging operational configuration, backup and rollback runbooks, and a permission-gated payment review workflow. New persistence and API are justified only for actionable review state. Exercise timeout/retry and confirm restore under staging controls. |
| 3. Client and compliance validation | WEB-001, MOB-001, MOB-002, PAY-002, FIS-001, SEC-003 | Add browser API fixtures, signed client workflows, and retention procedures. Test current v2 routes and payment/fiscal documents with authorized accounts and physical devices where required. Gate each native feature on SDK, hardware and signed build evidence. |
| 4. Commercial self-service | SAAS-001 then SAAS-002 | Add separate subscription models/provider flow and account UI, then apply plan checks at existing outlet/staff permission boundaries. Requires commercial terms and authorized platform billing service. Completion includes billing retry/replay, grace and isolation tests. |
| 5. Pilot and measured expansion | SCL-001, AUTH-001, PAY-003 and UX-001 | Run a controlled restaurant pilot, establish throughput and support metrics, address privileged recovery, and consider extra providers and optional capabilities once the product scope is chosen. Add infrastructure only after workload or approved integration evidence. |

FIN-001 and SEC-001 are complete. The next step for SEC-002 is staging ingress qualification. FIN-002 requires approved fiscal rules and sign-off. The [launch blockers](launch-blockers.md) distinguish pilot and paid production gates.

FIN-002 safety and arithmetic work is verified. Approved policy, tax snapshots and end-to-end taxable operations remain pending.
