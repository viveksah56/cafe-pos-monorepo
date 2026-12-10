# Frontend setup

Start the backend and run `npm ci`, `npm run check` and `npm run dev` in `frontend/`. The Vite proxy forwards `/api` to Express at `127.0.0.1:3001`; the development override is `CAFE_POS_API_TARGET`. Open the browser with the same origin configured as `PUBLIC_ORIGIN` on the backend.

Use `npm run build` to generate production assets. See the [same-origin deployment](../deployment/docker.md) and [web verification](../testing/frontend-testing.md).
