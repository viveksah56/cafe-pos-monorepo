# Launch blockers

| Launch scope | Required gates |
| --- | --- |
| Internal fixture-based cash pilot | Controlled users and sample data, NPR, approved demonstration settings, mock gateways and no live fiscal promises. |
| Paying restaurant operation | FIN-002, SEC-002 and OPS-001. FIN-001 and SEC-001 are verified. Complete hosted WEB-001 verification. Native delivery is conditional on MOB-001/MOB-002. |
| Digital or fiscal features in production offer | PAY-001 and PAY-002 for digital. FIS-001 for fiscal. Additional providers are optional and require authorized contracts. |
| Commercial self-service SaaS | Paying-restaurant gates plus SAAS-001 and SAAS-002. |
| Wider deployment | Scope above plus representative capacity evidence, staged rollback and backup restore, observability and support ownership. |

Open items are described in the [backlog](remaining-tasks.md). A build, migration or fixture pass does not clear a launch gate that requires an external test.

FIN-002 safety gates are verified. The production gate remains open until approved tax treatment and snapshot-backed fiscal documents are verified.

SEC-002 production application controls passed local verification. The launch gate still requires Docker and Nginx qualification, staging TLS, browser and native authentication, payment-return checks and shared rate limiting across API replicas. [SEC-002 verification](implementation/sec-002.md)

PAY-001 passed local mocked-provider recovery tests. The digital payment launch gate still requires authorized merchant testing and a qualified reconciliation process for Khalti attempts missing a provider reference. [PAY-001 verification](implementation/pay-001.md)

SAAS-001 has a locally verified subscription lifecycle and separate billing ledger. Commercial launch still requires approval of the platform's tax, invoicing, cancellation and renewal terms, plus an authorized platform checkout provider and staging verification. SAAS-002 remains the separate entitlement enforcement task. [SAAS-001 verification](implementation/saas-001.md)

SAAS-002 has locally verified entitlement and quota controls. Approve legacy onboarding, grace, downgrade remediation and staged policy before switching on managed mode. The approved platform checkout path from SAAS-001 remains a commercial launch dependency. [SAAS-002 verification](implementation/saas-002.md)

WEB-001 adds browser and live API contract verification for core workflows. The local contract suite passes after updating four subscription response schemas. A passing hosted run remains outstanding. [WEB-001 verification](implementation/web-001.md)

PAY-002 has local gateway, browser and mobile fixture evidence. The production allowlist defaults to empty. Khalti and eSewa still require individual merchant sandbox, native return and settlement evidence. [PAY-002 verification](implementation/pay-002.md)

FIS-001 verified historical copy rendering and export guards locally. The fiscal launch gate remains blocked on FIN-002 snapshots, OPS-001 staging, applicable IRD authorization, acknowledged taxpayer submissions and physical receipt evidence. [FIS-001 verification](implementation/fis-001.md)

MOB-001 Android staging artifacts passed signature and metadata checks with a temporary key. Qualification requires approved signing credentials, full Xcode, hosted release runs and physical Android and iOS devices. [MOB-001 verification](implementation/mob-001.md)

MOB-002 network printing and payment-link navigation are wired into the authenticated app. Qualify the approved provider handoff and supported physical printers on signed devices. Native Bluetooth and USB transport are still open. [MOB-002 verification](implementation/mob-002.md)

PAY-003 dynamic QR gateway types, fail-closed Fonepay/NEPALPAY adapter scaffolds, and React/Flutter QR dialogs are implemented. Both providers remain disabled until authorized merchant/acquirer specifications, sandbox credentials, and certification are obtained. [PAY-003 verification](implementation/pay-003.md)
