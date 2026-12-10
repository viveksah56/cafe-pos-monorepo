# Flutter API integration

CafeApi uses /api/v2 and validates the generic envelope before exposing JSON payloads. Cursor-based services preserve pagination and scoped query parameters. The error mapper exposes status, code, request ID, and field errors. Transport failures have no HTTP status. PDF responses bypass JSON decoding. Authentication cookies remain in memory.

Deploy the updated backend before distributing the new mobile build. See [migration](../refactoring/api-response-migration.md) for installed clients using the old API.

Shared operation forms can map a field to a different API path. Merchant settings use the API paths for the merchant identifier and secret so server validation appears at the corresponding input.
