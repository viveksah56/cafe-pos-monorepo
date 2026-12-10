# JSON response format

Every application JSON response on /api/v2 has exactly three top-level properties.

```json
{
  "data": { "state": "pending" },
  "status": { "success": true, "code": "PAYMENT_PENDING", "message": "Payment is still pending" },
  "meta": { "timestamp": "2026-11-29T01:44:00.000Z", "requestId": "req-example" }
}
```

`data` may contain any JSON value. On failure it is null. HTTP carries the transport status. `status.success` describes the API operation. Payment state is in the payload. `X-Request-Id` and `X-Request-Ref` both match `meta.requestId`. The server allocates a fresh ID and UTC timestamp for each response, including idempotent replays.
