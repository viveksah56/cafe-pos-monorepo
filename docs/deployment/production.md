# Production deployment

Build the backend and frontend using their lockfiles and Node 24. Back up PostgreSQL and test the restore. Apply migrations once using a migration account, then run API replicas with scoped runtime database credentials and a pool limit sized for the total number of replicas. The provided Compose setup uses one PostgreSQL account for local qualification. Use separate runtime and migration identities in production.

## HTTPS ingress

Set `CAFE_POS_INGRESS_HOST` to the hostname served by the web application. Point its DNS at the ingress. Set `CAFE_POS_TLS_DIR` to the absolute directory containing `fullchain.pem` and `privkey.pem`. Mount this read-only and restrict access to the private key. Provision a publicly trusted certificate, automate renewal outside this stack, and reload Nginx after replacement. Inject `POSTGRES_PASSWORD`, `AUTH_TOKEN_SECRET` and, when enabling merchant payments, the distinct `PAYMENT_ENCRYPTION_KEY` from the deployment secret store. See the [configuration policy](../security/production-security.md).

Validate the merged deployment before starting containers. These commands require a Docker Compose version that supports the port override tag. [Compose merge rules](https://docs.docker.com/reference/compose-file/merge/)

```bash
docker compose -f docker-compose.yml -f docker-compose.production.yml config --quiet
docker compose -f docker-compose.yml -f docker-compose.production.yml up --build -d
docker compose -f docker-compose.yml -f docker-compose.production.yml exec web nginx -t
```

Only Nginx publishes ports. The overlay attaches it to the edge network at `172.29.42.10`. The API trusts that exact address on the edge network and also connects to the private database network. Change the subnet, the reserved ingress address and `TRUSTED_PROXY_IPS` together if there is a network conflict. Keep one public `web` service for shared throttle enforcement. The API service can have multiple replicas behind that ingress. Validate Docker DNS distribution and upstream-downtime behavior during qualification.

Deploy the API before publishing new web or native clients. Vite defaults to the same origin and Flutter Profile/Release requires an explicit HTTPS API origin. Keep legacy v1 only while supporting older clients. [Client rollout and compatibility](../refactoring/api-response-migration.md)

## Staging acceptance checks

1. Check HTTP redirection, the TLS chain, HSTS, and readiness through the real staging hostname. Confirm the API and PostgreSQL ports are unreachable publicly.
2. Try spoofed forwarding headers through Nginx and a direct request from an untrusted private peer. Confirm Nginx replaces client input and the API rejects the direct request.
3. Sign in through a browser and a native test build. Check cookie attributes, allowed and denied origins, missing and invalid CSRF, logout, and session expiry. Validate browser cookie behavior on any separately hosted frontend.
4. Send a controlled request burst with at least two API replicas behind the same ingress. Confirm the edge shares its client budgets across upstreams. Check 429 response shape, Retry-After, 413 response shape and request-reference correlation. Exercise ingress unavailability and recovery.
5. Use approved provider test-mode credentials to verify checkout redirects, return pages and independent payment verification. Verify receipt PDF handling and guest order flows. Inspect API and ingress logs for credential and query-string redaction.
6. Record the deployment configuration and test outcomes before enabling live providers or CBMS. The [SEC-002 verification record](../audit/implementation/sec-002.md) tracks the pending staging checks.

Merchant gateway checkout requires `ENABLE_MERCHANT_PAYMENTS=true` and an explicit `QUALIFIED_LIVE_PAYMENT_PROVIDERS` allowlist. Add each provider after its merchant qualification. Production sandbox profiles are unavailable. [PAY-002 qualification](../audit/implementation/pay-002.md)
