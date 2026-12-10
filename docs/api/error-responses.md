# Error response example

HTTP 400 uses `application/json` and the standard envelope.

```json
{
  "data": null,
  "status": { "success": false, "code": "INVALID_JSON", "message": "Invalid JSON request" },
  "meta": { "timestamp": "2026-11-29T01:44:00.000Z", "requestId": "req-example" }
}
```

Use `status.code` for recovery. Both request tracking headers match `meta.requestId`. See [error handling](error-handling.md) and [OpenAPI](openapi.json).
