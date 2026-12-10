# Authorization

The API resolves permissions from the server-side staff session. Owner scope follows the business and active outlets. Assigned staff use outlet memberships and, where relevant, station memberships. Guest and device flows use separate credentials.

Every new resource mutation should authorize scope, validate input, and execute with the expected revision and an idempotency key where applicable. The API returns 404 for an out-of-scope resource and 403 when the authenticated role lacks the operation's permission.

## Subscription entitlements

SAAS-002 evaluates business entitlements after authentication, authorization and outlet checks on mapped operations. Quota decisions are part of the resource transaction. Financial recovery and account management retain existing authorization. Enforcement defaults to off. [Entitlement policy](../subscriptions/entitlements.md)
