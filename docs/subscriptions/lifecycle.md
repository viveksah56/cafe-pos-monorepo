# Subscription lifecycle

| Status | Transitions and effect |
| --- | --- |
| Pending | A price was selected. The owner may begin an eligible trial, prepare an activation invoice, or withdraw an unpaid term when there is no live payment. |
| Trialing | Access dates use the published trial duration. A verified activation payment can start a paid term. A plan change during a trial stages the conversion price. The trial end date stays fixed. |
| Active | A paid term uses an anchored UTC monthly or yearly interval. A queued change is billed on the next renewal. A prepaid renewal activates at the existing period end. |
| Past due | An unpaid term reached its end and still has grace remaining. The job prepares one renewal invoice when the platform invoice policy is configured. |
| Expired | A trial or grace period elapsed. Unstarted overdue renewal invoices are voided. An unresolved provider payment remains in review. |
| Cancelled | A scheduled cancellation reached the end of a term, or an unpaid term was closed without a pending payment. Purchase of a new term requires a new selection and invoice. |
| Suspended | A platform administrator placed the subscription on hold. Reactivation restores the previous state and reevaluates elapsed deadlines. |

Owner cancellation of an active paid term is scheduled at its end. Prepaid future terms and unresolved payments require review before cancellation. Future paid-term changes take effect through verified renewal. The implementation has no proration, automatic recurring charges, automatic refunds or immediate paid cancellation.

## Running the job

Build the backend, apply the migrations once and run `npm run subscriptions:tick` from the backend package as a periodic scheduler command. Supply the deployed database and policy environment. Choose the cadence as part of the operating policy. The command scans due subscriptions in bounded batches, reevaluates each in a serializable transaction, reports failure via exit status, and can be rerun after downtime. Paid renewals, expiry, grace, and scheduled cancellation processing are replay-safe. It skips administratively archived businesses. No provider reconciliation runs while there is no approved adapter.

The job processes commercial state and records audit history. It never deletes tenants or enforces entitlements. [Platform billing](platform-billing.md)
