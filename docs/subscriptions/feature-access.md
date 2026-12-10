# Feature access mapping

| Key | Commercially controlled operations |
| --- | --- |
| pos | New counter sales and orders, drawer opening, held-order saves, new scheduling, and counter catalog creation and availability changes. |
| kitchen_display | Station creation and editing. Authorized station views, ticket advances and handoff remain accessible for fulfillment. |
| table_management | New tables, seating, rounds and reservations. Closing tables, voids and completing existing bills remain accessible. |
| guest_ordering | Issuing a menu link, retrieving the public menu and submitting a guest order. Tracking and staff resolution of submitted orders are preserved. Public denial uses the existing generic link error. |
| inventory | New stock items and operational adjustments. |
| advanced_inventory | Recipe editing and new transfers. Existing transfer processing remains available. |
| procurement | New suppliers and purchases. Existing purchase processing remains available. |
| digital_payments | New provider tenders and gateway choices for new collections. Existing checkout reservations, verification, recovery and settlement keep their authorization. |
| advanced_reports | Interactive cross-outlet summary. Historical reports and separately authorized CSV exports stay available. |
| custom_branding | Changes to the business logo, tagline or accent color. Existing branding remains readable. |

The registry recognizes earlier aliases for advancedReports, reports, maxOutlets, maxStaff, maxRegisters and maxDevices. In managed mode, publication rejects unsupported or duplicate canonical keys and numeric quotas on boolean features. Missing features deny the affected mapped operation. Multi-outlet capacity is governed by max_outlets. The application uses shared APIs for browser and mobile access, and provides no standalone mobile or audit-export feature.

Mapped commands check within the existing authorized transaction. Quotas, gateway tender reservation and public guest ordering also check at their service boundaries. The subscription job never initiates commercial restaurant work. Login, subscriptions, receipts and history, authorized exports, payment verification, refunds, fiscal corrections, and audit reads retain their existing permission and ownership checks.
