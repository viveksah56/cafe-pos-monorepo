# API errors

Controllers and services throw `AppError(status, code, title)` or its compatibility subclass `Problem`. Express 5 forwards rejected handlers to the central middleware. The normalizer translates malformed JSON, payload limits, Zod errors, and selected Prisma failures. Unknown errors return an opaque 500 response with a request reference.

The current API sends JSON errors with `data: null`, a structured `status`, and request `meta`. Optional legacy v1 keeps its original Problem JSON format. The server logs the request reference, safe application error code, HTTP status and applicable Prisma code. It keeps stack traces, SQL and secrets out of responses and structured logs.

See [error responses](../api/error-responses.md) and [HTTP error tests](../../backend/test/unit/http-errors.test.ts).
