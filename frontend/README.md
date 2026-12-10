# Cafe Pos Web

This independent Vite and React project uses TypeScript, shadcn Base UI components, Tailwind CSS 4, Axios, TanStack Query, TanStack Table and React Router. Use the Base UI registry preset in `components.json` when adding shadcn components.

Start the local [backend](../backend/README.md), then run:

```bash
npm ci
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). Vite proxies requests under `/api` to `http://127.0.0.1:3001`. The default setup requires only `backend/.env`. To change the proxy target, set `CAFE_POS_API_TARGET` in `frontend/.env`. Staff sessions use the same-origin API cookie. Remember this device makes the cookie persist for the existing eight-hour session lifetime.

The signed-in app shares one responsive shadcn Base UI sidebar, top bar, page header, and dialog pattern. The sidebar shows only the outlet tools granted by the session. On phones it opens as a sheet. Wide tables scroll inside their own panel. Outlet pickers use compact API reads, and the outlet directory requests permitted operating totals. The owner report loads its chart code when it has data to chart.

Dashboard pages, outlet tools, billing, staff access and audit read from the Express API. Payment provider settings live under **Outlet details** for outlet administrators with settings permissions. Register, table, kitchen, scheduled fulfillment, purchasing, stock, and finance writes invalidate the relevant query caches. Browser and Flutter outlet navigation use immutable slugs.

Run `npm run check` for type checks or `npm run build` for the web build. See the [local operating procedures](../docs/local-operations.md) and [OpenAPI contract](../docs/api/openapi.json).

The login page uses a local café photograph and a 150px Vanta NET header. The workspace uses the shadcn Base UI sidebar. SSO, Request Access, and Sign out use dialogs. Set `VITE_SSO_URL` and `VITE_ACCESS_REQUEST_URL` in `frontend/.env` when those services are available. The SSO endpoint must establish a Cafe Pos session before redirecting back to the app.
