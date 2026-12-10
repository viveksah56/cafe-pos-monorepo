# Remaining External Blockers (QA-003)

**Reconciliation Date:** 2026-12-06

| Task ID | Priority | External Dependency | Required Action / Evidence | Impacted Launch Scopes |
| --- | --- | --- | --- | --- |
| `OPS-001` | **P0** | Hosting, TLS certificates, off-site backup storage | Provision staging/prod host, mount TLS certs (`CAFE_POS_TLS_DIR`), execute `pg_dump` + restore drill, verify rollback procedure. | Hosted staging, Cash pilot, Paid SaaS |
| `PAY-002` | **P1** | Live Khalti & eSewa merchant accounts | Obtain authorized merchant credentials, test live/sandbox callbacks & settlement reports, add provider to `QUALIFIED_LIVE_PAYMENT_PROVIDERS`. | Digital payment pilot, Paid SaaS |
| `FIS-001` | **P1** | Nepal IRD CBMS taxpayer credentials | Obtain taxpayer test/live credentials, verify acknowledged invoice & credit-note submissions, and validate physical receipt layout. | Fiscal-enabled production |
| `MOB-001` | **P1** | Flutter SDK, Android keystore, Xcode & Apple Developer Team | Run `.github/workflows/mobile-android.yml` and `mobile-ios.yml` with production signing secrets. | Android release, iOS release |
| `MOB-002` | **P1** | Physical ESC/POS thermal printers & Android/iOS devices | Qualify network/Bluetooth/USB printing and native payment-return deep links on physical hardware. | Android release, iOS release |
| `PAY-003` | **P2** | Fonepay & NEPALPAY acquirer specs & contracts | Obtain official dynamic QR API specifications, sandbox credentials, and certification (adapters remain fail-closed until qualified). | Optional QR providers (non-blocking if excluded) |
