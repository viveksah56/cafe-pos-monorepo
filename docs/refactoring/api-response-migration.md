# API response migration

| Previous contract | Standard contract |
| --- | --- |
| `{ data }` | `{ data, status, meta }` |
| Top-level problem title, code, and request reference | `status.message`, `status.code`, and `meta.requestId` |
| `meta.nextCursor` | `meta.pagination.nextCursor` |
| Gateway, role and fiscal metadata | Retained alongside request metadata |
| Empty 204, CSV or PDF | Existing transport and response media |

The new React and Flutter clients request /api/v2. Deploy the server before updating clients. For an installation with old mobile or device clients, set `ENABLE_LEGACY_API_V1=true` before staging the server rollout. This preserves the old v1 success and Problem JSON formats on the same business routes. Verify old and new clients against staging and remove the switch once the older clients have upgraded. Without the switch both aliases return the standard envelope.

The repository identifies older clients by their v1 requests. Installed builds and external API consumers are deployment-specific and were unavailable for inspection. The rollout owner should use version traffic to decide when to remove the switch. See the [original endpoint inventory](api-response-inventory.md).
