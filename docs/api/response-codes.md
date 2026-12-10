# Response codes

Common success codes are `SUCCESS`, `CREATED`, `UPDATED`, `DELETED`, `FETCHED`, and `ACCEPTED`. Domain codes include `ACCOUNT_REGISTERED`, `LOGIN_SUCCESS`, `PRODUCT_CREATED`, `PRODUCT_UPDATED`, `ORDER_CREATED`, `GATEWAY_CONFIGURED`, `TENDER_RECORDED`, `PAYMENT_INITIATED`, `PAYMENT_PENDING`, `PAYMENT_VERIFIED`, and `REFUND_COMPLETED`. `PAYMENT_VERIFIED` indicates that the status check finished. The payload distinguishes confirmed and failed tenders.

Existing application error codes remain stable. New normalized failure codes include `UNSUPPORTED_MEDIA_TYPE` and `PAYMENT_PROVIDER_TIMEOUT`. Clients use codes for decisions and messages for display.

Financial conflicts return HTTP 409. `TAX_POLICY_NOT_APPROVED` pauses tax-enabled checkout and activation. `FISCAL_SNAPSHOT_REQUIRED` pauses new fiscal preparation or submission. `FINANCIAL_SNAPSHOT_CONFLICT` indicates saved order line amounts do not reconcile. Existing records retain their recorded values.
