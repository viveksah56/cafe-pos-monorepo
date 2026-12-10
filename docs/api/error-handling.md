# Error handling

JSON errors use the same envelope and a non-2xx HTTP status. `data` is null. `status.errors` is optional and contains a validated property path, an issue code, and safe text. Paths use dotted notation such as `items.0.quantity`. Input values, stack traces, database constraint details, and provider response bodies are excluded.

Typical statuses are 400 for bad input or JSON, 401 for a missing session, 403 for denied actions, 404 for missing or inaccessible resources, 409 for conflicts, 413 for oversized bodies, 415 for unsupported request encoding or media, 429 for rate limits, 500 for unexpected failures, 501 for unsupported gateways, 502 for provider failures, 503 for unavailable dependencies, and 504 for a provider timeout. The application retains existing cookie and rate-limit headers.
