# Cafe POS Web

This independent Vite and React project uses TypeScript, shadcn Base UI components, Tailwind CSS 4, Axios, TanStack Query, TanStack Table and React Router. Use the Base UI registry preset in `components.json` when adding shadcn components.

## Features

- Role-based workspaces for cashiers, servers, kitchen staff, stock clerks, finance, owners, and administrators.
- Cash counter, dining floor, QR ordering, kitchen display, and scheduled fulfillment.
- Bills, printable receipts, drawer reconciliation, settlements, and outlet reporting.
- Catalog, inventory, purchasing, equipment, staff permissions, and audit activity.

## Run locally

Start the local backend, then run these commands from `frontend/`. [Backend setup](../backend/README.md#setup)

```bash
npm ci
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). Vite proxies requests under `/api` to `http://127.0.0.1:3001`. The default setup requires only `backend/.env`. To change the proxy target, set `CAFE_POS_API_TARGET` in `frontend/.env`. Staff sessions use the same-origin API cookie. Remember this device makes the cookie persist for the existing eight-hour session lifetime.

The signed-in app shares one responsive shadcn Base UI sidebar, top bar, page header, and dialog pattern. The sidebar shows only the outlet tools granted by the session. On phones it opens as a sheet. Wide tables scroll inside their own panel. Outlet pickers use compact API reads, and the outlet directory requests permitted operating totals. The owner report loads its chart code when it has data to chart.

Dashboard pages, outlet tools, billing, staff access and audit read from the Express API. Payment provider settings live under **Outlet details** for outlet administrators with settings permissions. Register, table, kitchen, scheduled fulfillment, purchasing, stock, and finance writes invalidate the relevant query caches. Browser and Flutter outlet navigation use immutable slugs.

Run `npm run check` for type checks, `npm test` for unit tests, and `npm run build` for the production bundle. For database-backed browser tests, use the workflow documented in the browser testing guide. [Browser testing](../docs/testing/browser-testing.md) · [OpenAPI](../docs/api/openapi.json)

Set `VITE_SSO_URL` and `VITE_ACCESS_REQUEST_URL` in `frontend/.env` when those services are available. The SSO endpoint must establish a Cafe POS session before redirecting back to the app.
