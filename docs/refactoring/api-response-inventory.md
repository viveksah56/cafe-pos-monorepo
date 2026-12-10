# API contract inventory before migration

The table records the documented route and response media before the envelope change. The controller inventory below captures actual emitters, including routes mounted through nested routers.

| Method | Route | Legacy successful HTTP responses |
| --- | --- | --- |
| GET | `/dashboards/summary` | 200 application/json |
| GET | `/outlets/{outletSlug}/billing/gateways` | 200 application/json |
| PUT | `/outlets/{outletSlug}/billing/gateways/{provider}` | 200 application/json |
| GET | `/reports/outlet-summary` | 200 application/json, text/csv |
| GET | `/outlets/{outletSlug}/fulfillment/scheduled` | 200 application/json |
| POST | `/outlets/{outletSlug}/fulfillment/scheduled` | 201 application/json |
| POST | `/outlets/{outletSlug}/fulfillment/scheduled/{scheduledSlug}/advance` | 200 application/json |
| GET | `/outlets/{outletSlug}/billing/methods` | 200 application/json |
| GET | `/outlets/{outletSlug}/billing/orders/{orderSlug}` | 200 application/json |
| POST | `/outlets/{outletSlug}/billing/orders/{orderSlug}/bills` | 201 application/json |
| POST | `/outlets/{outletSlug}/billing/counter-orders` | 201 application/json |
| GET | `/outlets/{outletSlug}/billing/bills` | 200 application/json |
| GET | `/outlets/{outletSlug}/billing/bills/{billSlug}` | 200 application/json |
| POST | `/outlets/{outletSlug}/billing/bills/{billSlug}/tenders` | 201 application/json |
| GET | `/outlets/{outletSlug}/billing/tenders/{tenderSlug}/checkout` | 200 application/json |
| POST | `/outlets/{outletSlug}/billing/tenders/{tenderSlug}/checkout` | 200 application/json |
| GET | `/outlets/{outletSlug}/billing/tenders/{tenderSlug}/esewa-form` | 200 application/json |
| GET | `/payments/checkout` | 200 application/json |
| POST | `/outlets/{outletSlug}/billing/tenders/{tenderSlug}/verify` | 200 application/json |
| POST | `/outlets/{outletSlug}/billing/bills/{billSlug}/receipt` | 201 application/json |
| POST | `/outlets/{outletSlug}/billing/receipts/{receiptSlug}/refunds` | 201 application/json |
| GET | `/outlets/{outletSlug}/billing/settlements` | 200 application/json |
| POST | `/outlets/{outletSlug}/billing/settlements` | 201 application/json |
| GET | `/outlets/{outletSlug}/billing/settlements/unmatched` | 200 application/json |
| GET | `/outlets/{outletSlug}/billing/fiscal` | 200 application/json |
| POST | `/outlets/{outletSlug}/billing/fiscal` | 201 application/json |
| GET | `/outlets/{outletSlug}/billing/fiscal/{fiscalSlug}` | 200 application/json |
| GET | `/outlets/{outletSlug}/billing/fiscal/{fiscalSlug}/pdf` | 200 application/pdf |
| POST | `/outlets/{outletSlug}/billing/fiscal/{fiscalSlug}/submit` | 200 application/json |
| GET | `/outlets/{outletSlug}/counter/holds` | 200 application/json |
| POST | `/outlets/{outletSlug}/counter/holds` | 201 application/json |
| POST | `/outlets/{outletSlug}/counter/holds/{heldOrderSlug}/discard` | 200 application/json |
| GET | `/outlets/{outletSlug}/counter/daybook` | 200 application/json |
| GET | `/outlets/{outletSlug}/counter/drawers` | 200 application/json |
| POST | `/outlets/{outletSlug}/counter/drawers/{drawerSlug}/movements` | 201 application/json |
| GET | `/outlets/{outletSlug}/counter/receipts` | 200 application/json |
| POST | `/outlets/{outletSlug}/counter/receipts/{receiptSlug}/refund` | 201 application/json |
| GET | `/outlets/{outletSlug}/reports/sales` | 200 application/json, text/csv |
| GET | `/outlets/{outletSlug}/floor/tables` | 200 application/json |
| POST | `/outlets/{outletSlug}/floor/tables` | 201 application/json |
| POST | `/outlets/{outletSlug}/floor/tables/{tableSlug}/seat` | 200 application/json |
| POST | `/outlets/{outletSlug}/floor/tables/{tableSlug}/release` | 200 application/json |
| POST | `/outlets/{outletSlug}/floor/tables/{tableSlug}/move` | 200 application/json |
| POST | `/outlets/{outletSlug}/floor/tables/{tableSlug}/orders` | 201 application/json |
| POST | `/outlets/{outletSlug}/floor/orders/{orderSlug}/pay` | 201 application/json |
| POST | `/outlets/{outletSlug}/floor/orders/{orderSlug}/void` | 200 application/json |
| GET | `/outlets/{outletSlug}/floor/reservations` | 200 application/json |
| POST | `/outlets/{outletSlug}/floor/reservations` | 201 application/json |
| POST | `/outlets/{outletSlug}/floor/reservations/{reservationSlug}/cancel` | 200 application/json |
| POST | `/outlets/{outletSlug}/floor/tables/{tableSlug}/menu-link` | 201 application/json |
| GET | `/outlets/{outletSlug}/floor/guest-orders` | 200 application/json |
| POST | `/outlets/{outletSlug}/floor/guest-orders/{guestOrderSlug}/resolve` | 200 application/json |
| GET | `/guest/table/menu` | 200 application/json |
| POST | `/guest/table/orders` | 201 application/json |
| GET | `/guest/table/tracking` | 200 application/json |
| GET | `/outlets/{outletSlug}/inventory/items` | 200 application/json |
| POST | `/outlets/{outletSlug}/inventory/items` | 201 application/json |
| GET | `/outlets/{outletSlug}/inventory/items/{stockSlug}/movements` | 200 application/json |
| POST | `/outlets/{outletSlug}/inventory/items/{stockSlug}/movements` | 201 application/json |
| GET | `/outlets/{outletSlug}/inventory/recipes` | 200 application/json |
| PUT | `/outlets/{outletSlug}/inventory/recipes/{productSlug}` | 200 application/json |
| GET | `/outlets/{outletSlug}/purchasing/suppliers` | 200 application/json |
| POST | `/outlets/{outletSlug}/purchasing/suppliers` | 201 application/json |
| GET | `/outlets/{outletSlug}/purchasing/orders` | 200 application/json |
| POST | `/outlets/{outletSlug}/purchasing/orders` | 201 application/json |
| POST | `/outlets/{outletSlug}/purchasing/orders/{purchaseSlug}/advance` | 200 application/json |
| GET | `/outlets/{outletSlug}/inventory/transfers` | 200 application/json |
| POST | `/outlets/{outletSlug}/inventory/transfers` | 201 application/json |
| POST | `/outlets/{outletSlug}/inventory/transfers/{transferSlug}/advance` | 200 application/json |
| GET | `/outlets/{outletSlug}/equipment/registers` | 200 application/json |
| POST | `/outlets/{outletSlug}/equipment/registers` | 201 application/json |
| PATCH | `/outlets/{outletSlug}/equipment/registers/{registerSlug}` | 200 application/json |
| POST | `/outlets/{outletSlug}/equipment/stations` | 201 application/json |
| PATCH | `/outlets/{outletSlug}/equipment/stations/{stationSlug}` | 200 application/json |
| GET | `/outlets/{outletSlug}/equipment/devices` | 200 application/json |
| GET | `/outlets/{outletSlug}/prep/expo` | 200 application/json |
| POST | `/outlets/{outletSlug}/prep/expo/{orderSlug}/handoff` | 200 application/json |
| GET | `/outlets/{outletSlug}/counter/menu` | 200 application/json |
| POST | `/outlets/{outletSlug}/counter/menu` | 201 application/json |
| PATCH | `/outlets/{outletSlug}/counter/menu/{productSlug}` | 200 application/json |
| GET | `/outlets/{outletSlug}/counter/registers` | 200 application/json |
| POST | `/outlets/{outletSlug}/counter/registers/{registerSlug}/open` | 201 application/json |
| POST | `/outlets/{outletSlug}/counter/drawers/{drawerSlug}/close` | 200 application/json |
| POST | `/outlets/{outletSlug}/counter/sales` | 201 application/json |
| GET | `/outlets/{outletSlug}/counter/receipts/{receiptSlug}` | 200 application/json |
| GET | `/outlets/{outletSlug}/prep/stations` | 200 application/json |
| GET | `/outlets/{outletSlug}/prep/stations/{stationSlug}/tickets` | 200 application/json |
| POST | `/outlets/{outletSlug}/prep/tickets/{ticketSlug}/advance` | 200 application/json |
| POST | `/auth/logout-all` | 204 empty or unspecified |
| POST | `/auth/password/change` | 204 empty or unspecified |
| POST | `/auth/password/reset` | 204 empty or unspecified |
| DELETE | `/staff/invitations/{invitationSlug}` | 204 empty or unspecified |
| POST | `/staff/memberships/{membershipSlug}/password-reset` | 201 application/json |
| DELETE | `/outlets/{outletSlug}/devices/{deviceSlug}` | 204 empty or unspecified |
| GET | `/devices/session` | 200 application/json |
| POST | `/devices/credentials/rotate` | 201 application/json |
| POST | `/auth/login` | 200 application/json |
| GET | `/auth/session` | 200 application/json |
| POST | `/auth/logout` | 204 empty or unspecified |
| GET | `/outlets` | 200 application/json |
| POST | `/outlets` | 201 application/json |
| GET | `/outlets/{outletSlug}/settings` | 200 application/json |
| PUT | `/outlets/{outletSlug}/settings` | 200 application/json |
| POST | `/staff/invitations` | 201 application/json |
| GET | `/roles` | 200 application/json |
| POST | `/roles` | 201 application/json |
| PUT | `/roles/{roleSlug}` | 200 application/json |
| POST | `/approvals` | 201 application/json |
| POST | `/approvals/{approvalSlug}/decision` | 200 application/json |
| GET | `/outlets/{outletSlug}/audit` | 200 application/json |
| GET | `/outlets/{outletSlug}/products` | 200 application/json |
| POST | `/products` | 201 application/json |
| PATCH | `/products/{productSlug}` | 200 application/json |
| GET | `/products/{productSlug}` | 200 application/json |
| POST | `/products/{productSlug}/variants` | 201 application/json |
| POST | `/products/{productSlug}/modifier-groups` | 201 application/json |
| POST | `/products/{productSlug}/combos` | 201 application/json |
| POST | `/categories` | 201 application/json |
| POST | `/menu-sets` | 201 application/json |
| GET | `/menu-sets` | 200 application/json |
| POST | `/outlets/{outletSlug}/menu-publications` | 201 application/json |
| PUT | `/outlets/{outletSlug}/availability` | 200 application/json |
| PUT | `/outlets/{outletSlug}/channels/{channel}` | 200 application/json |
| GET | `/outlets/{outletSlug}/tables` | 200 application/json |
| POST | `/outlets/{outletSlug}/tables` | 201 application/json |
| POST | `/outlets/{outletSlug}/spaces` | 201 application/json |
| POST | `/tables/{tableSlug}/qr-publications` | 201 application/json |
| POST | `/outlets/{outletSlug}/table-sessions` | 201 application/json |
| POST | `/table-sessions/{sessionSlug}/moves` | 201 application/json |
| POST | `/table-sessions/{sessionSlug}/close` | 200 application/json |
| GET | `/outlets/{outletSlug}/reservations` | 200 application/json |
| POST | `/outlets/{outletSlug}/reservations` | 201 application/json |
| POST | `/reservations/{reservationSlug}/actions` | 200 application/json |
| GET | `/outlets/{outletSlug}/orders` | 200 application/json |
| POST | `/outlets/{outletSlug}/orders` | 201 application/json |
| GET | `/orders/{orderSlug}` | 200 application/json |
| PATCH | `/orders/{orderSlug}` | 200 application/json |
| POST | `/orders/{orderSlug}/accept` | 200 application/json |
| POST | `/orders/{orderSlug}/voids` | 200 application/json |
| POST | `/orders/{orderSlug}/moves` | 200 application/json |
| POST | `/orders/{orderSlug}/dispatches` | 201 application/json |
| POST | `/orders/{orderSlug}/fulfillment-actions` | 200 application/json |
| GET | `/outlets/{outletSlug}/stations` | 200 application/json |
| POST | `/outlets/{outletSlug}/stations` | 201 application/json |
| POST | `/outlets/{outletSlug}/routing-rules` | 201 application/json |
| GET | `/stations/{stationSlug}/tickets` | 200 application/json |
| POST | `/tickets/{ticketSlug}/actions` | 200 application/json |
| GET | `/outlets/{outletSlug}/events` | 200 text/event-stream |
| POST | `/orders/{orderSlug}/checkout-quotes` | 200 application/json |
| POST | `/orders/{orderSlug}/bills` | 201 application/json |
| GET | `/bills/{billSlug}` | 200 application/json |
| POST | `/bills/{billSlug}/cash-checkout` | 201 application/json |
| POST | `/bills/{billSlug}/payment-attempts` | 201 application/json; 202 application/json |
| GET | `/payment-attempts/{paymentAttemptSlug}` | 200 application/json |
| POST | `/payment-webhooks/{provider}` | 200 application/json |
| POST | `/bills/{billSlug}/issue-invoice` | 201 application/json |
| GET | `/invoices/{invoiceSlug}` | 200 application/json |
| GET | `/invoices/{invoiceSlug}/document` | 200 application/pdf |
| POST | `/invoices/{invoiceSlug}/refunds` | 201 application/json; 202 application/json |
| GET | `/outlets/{outletSlug}/fiscal-submissions` | 200 application/json |
| POST | `/registers/{registerSlug}/sessions` | 201 application/json |
| POST | `/drawer-sessions/{sessionSlug}/movements` | 201 application/json |
| POST | `/drawer-sessions/{sessionSlug}/close` | 200 application/json |
| POST | `/outlets/{outletSlug}/day-closes` | 201 application/json |
| POST | `/outlets/{outletSlug}/settlements` | 201 application/json |
| POST | `/outlets/{outletSlug}/journals` | 201 application/json |
| GET | `/outlets/{outletSlug}/reports/sales-summary` | 200 application/json |
| POST | `/outlets/{outletSlug}/report-exports` | 202 application/json |
| GET | `/report-exports/{exportSlug}` | 200 application/json |
| GET | `/report-exports/{exportSlug}/file` | 200 application/octet-stream |
| POST | `/outlets/{outletSlug}/printers` | 201 application/json |
| GET | `/outlets/{outletSlug}/printers` | 200 application/json |
| POST | `/outlets/{outletSlug}/document-templates` | 201 application/json |
| POST | `/print-jobs/{printJobSlug}/reprints` | 201 application/json |
| POST | `/devices/print-jobs/claim` | 200 application/json; 204 empty or unspecified |
| POST | `/print-jobs/{printJobSlug}/sign` | 200 application/json |
| POST | `/print-jobs/{printJobSlug}/outcomes` | 200 application/json |
| POST | `/outlets/{outletSlug}/stock-locations` | 201 application/json |
| POST | `/stock-items` | 201 application/json |
| GET | `/outlets/{outletSlug}/stock-balances` | 200 application/json |
| POST | `/recipes` | 201 application/json |
| POST | `/outlets/{outletSlug}/stock-counts` | 201 application/json |
| POST | `/outlets/{outletSlug}/waste` | 201 application/json |
| POST | `/stock-transfers` | 201 application/json |
| POST | `/stock-transfers/{transferSlug}/dispatch` | 200 application/json |
| POST | `/stock-transfers/{transferSlug}/receive` | 200 application/json |
| POST | `/outlets/{outletSlug}/production-batches` | 201 application/json |
| POST | `/suppliers` | 201 application/json |
| GET | `/outlets/{outletSlug}/purchase-orders` | 200 application/json |
| POST | `/outlets/{outletSlug}/purchase-orders` | 201 application/json |
| POST | `/purchase-orders/{purchaseOrderSlug}/approve` | 200 application/json |
| POST | `/purchase-orders/{purchaseOrderSlug}/receipts` | 201 application/json |
| POST | `/customers` | 201 application/json |
| GET | `/customers/{customerSlug}/loyalty` | 200 application/json |
| GET | `/public/menus/{menuToken}` | 200 application/json |
| POST | `/public/orders` | 201 application/json |
| GET | `/public/orders/{trackingToken}` | 200 application/json |
| POST | `/public/orders/{trackingToken}/payment-attempts` | 202 application/json |
| GET | `/health/live` | 200 application/json |
| GET | `/health/ready` | 200 application/json |
| POST | `/orders/{orderSlug}/reject` | 200 application/json |
| POST | `/outlets/{outletSlug}/write-offs` | 201 application/json |
| POST | `/outlets/{outletSlug}/supplier-bills` | 201 application/json |
| GET | `/outlets/{outletSlug}/registers` | 200 application/json |
| POST | `/outlets/{outletSlug}/registers` | 201 application/json |
| POST | `/outlets/{outletSlug}/device-enrollments` | 201 application/json |
| POST | `/devices/credentials` | 201 application/json |
| POST | `/staff/invitations/accept` | 201 application/json |
| GET | `/staff/memberships` | 200 application/json |
| PUT | `/staff/memberships/{membershipSlug}` | 200 application/json |
| POST | `/outlets/{outletSlug}/guest-menu-links` | 201 application/json |
| GET | `/registers/{registerSlug}/active-session` | 200 application/json |
| GET | `/outlets/{outletSlug}` | 200 application/json |

## Express response emitters

| File | Direct JSON | Other format |
| --- | ---: | --- |
| `backend/src/modules/access-control/roles.controller.ts` | 3 |  |
| `backend/src/modules/audit/audit.controller.ts` | 2 |  |
| `backend/src/modules/auth/auth.controller.ts` | 1 | end, end, end, end |
| `backend/src/modules/billing/bills/billing.controller.ts` | 6 |  |
| `backend/src/modules/billing/fiscal/fiscal.controller.ts` | 4 | send |
| `backend/src/modules/billing/receipts/receipts.controller.ts` | 3 |  |
| `backend/src/modules/cash-register/cash.controller.ts` | 3 |  |
| `backend/src/modules/cash-register/register.controller.ts` | 3 |  |
| `backend/src/modules/catalog/catalog.controller.ts` | 3 |  |
| `backend/src/modules/devices/device.controller.ts` | 4 | end |
| `backend/src/modules/equipment/equipment.controller.ts` | 6 |  |
| `backend/src/modules/guest-ordering/guest.controller.ts` | 6 |  |
| `backend/src/modules/health/health.controller.ts` | 2 |  |
| `backend/src/modules/inventory/stock.controller.ts` | 6 |  |
| `backend/src/modules/inventory/transfers/transfers.controller.ts` | 3 |  |
| `backend/src/modules/kitchen/expo/expo.controller.ts` | 2 |  |
| `backend/src/modules/kitchen/prep.controller.ts` | 3 |  |
| `backend/src/modules/orders/counter-sales.controller.ts` | 1 |  |
| `backend/src/modules/orders/holds/holds.controller.ts` | 3 |  |
| `backend/src/modules/orders/scheduled/scheduled.controller.ts` | 3 |  |
| `backend/src/modules/outlets/outlets.controller.ts` | 4 |  |
| `backend/src/modules/payments/checkout/checkout-link.ts` | 1 |  |
| `backend/src/modules/payments/checkout/checkout.controller.ts` | 2 |  |
| `backend/src/modules/payments/gateways/esewa/esewa.adapter.ts` | 1 |  |
| `backend/src/modules/payments/gateways/khalti/khalti.adapter.ts` | 2 |  |
| `backend/src/modules/payments/merchant-config/merchant-config.controller.ts` | 3 |  |
| `backend/src/modules/payments/settlements/settlements.controller.ts` | 3 |  |
| `backend/src/modules/payments/tenders/floor-cash.controller.ts` | 1 |  |
| `backend/src/modules/payments/tenders/tenders.controller.ts` | 4 |  |
| `backend/src/modules/platform/platform.controller.ts` | 2 |  |
| `backend/src/modules/procurement/procurement.controller.ts` | 3 |  |
| `backend/src/modules/reports/dashboards/dashboard.controller.ts` | 1 |  |
| `backend/src/modules/reports/outlet-summary/outlet-summary.controller.ts` | 1 | send |
| `backend/src/modules/reports/sales/sales-report.controller.ts` | 1 | send |
| `backend/src/modules/staff/staff.controller.ts` | 5 | end |
| `backend/src/modules/suppliers/suppliers.controller.ts` | 2 |  |
| `backend/src/modules/tables/floor.controller.ts` | 10 |  |
| `backend/src/modules/tenants/business.controller.ts` | 2 |  |

Legacy successes used `data`, sometimes with cursor or feature metadata. Global errors used `application/problem+json` with top-level `title`, `code` and `requestRef`. Express body errors, not-found and credential rate limits reached that same handler. Provider-adapter JSON is inbound external data.
