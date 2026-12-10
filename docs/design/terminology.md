# Cafe POS — UI Terminology Dictionary

| Internal / Technical Term | Approved User-Facing Term (EN) | Nepali (`ne`) Scaffold |
|---|---|---|
| Tenant | Business | व्यवसाय |
| Tender | Payment | भुक्तानी |
| Checkout initialization | Start payment | भुक्तानी सुरु गर्नुहोस् |
| Generate KOT | Send to kitchen | भान्सामा पठाउनुहोस् |
| Fulfillment type | Order type | अर्डर प्रकार |
| Outstanding balance | Amount due | तिर्न बाँकी रकम |
| Payment reconciliation | Check payments / Payment summary | भुक्तानी जाँच |
| Procurement | Purchasing | खरिद |
| Inventory adjustment | Adjust stock | स्टक समायोजन |
| Entitlements | Included features | समावेश सुविधाहरू |
| Resource quota | Usage limit | प्रयोग सीमा |
| Merchant configuration | Payment settings | भुक्तानी सेटिङ |
| Authentication | Sign in | साइन इन |
| MFA | Two-step verification | दुई-चरण प्रमाणीकरण |
| Ambiguous payment | Payment needs checking | भुक्तानी जाँच आवश्यक छ |

Internal identifiers (database columns, Prisma models, API routes, permission keys like `payment.capture_cash` or `floor.close`, and `ApiError.code`) remain unchanged.
