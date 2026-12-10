# Local Docker deployment

The Compose stack builds the backend and frontend from their lockfiles. It starts PostgreSQL, applies migrations once, starts the API, then exposes Nginx at the configured loopback port. Nginx serves the Vite assets and proxies `/api/` to Express. PostgreSQL data uses a named volume.

Create a local root `.env` using [.env.example](../../.env.example). Set `POSTGRES_PASSWORD` and `AUTH_TOKEN_SECRET`, and keep `PUBLIC_ORIGIN` aligned with the browser URL. Set `PAYMENT_ENCRYPTION_KEY` if testing merchant configuration. Set `ENABLE_LEGACY_API_V1=true` only while supporting older clients. Compose readiness uses `/api/v2/health/ready`.

```sh
docker compose config --quiet
docker compose up --build
```

For a new volume, register the first business in the sign-in portal. The application provisions its owner, register and preparation stations. The local demo seed is designed for the existing host database. Stop the stack with `docker compose down` to keep the database volume.

The Compose definition is for local deployment. Configure production TLS and proxy trust explicitly, and keep backup storage outside the Compose volume.
