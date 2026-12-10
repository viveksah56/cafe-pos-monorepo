import http from "k6/http";
import { check, fail, sleep } from "k6";
import { BASE_URL, PROVISIONAL_THRESHOLDS } from "../config.js";

const tenants = [
  { identifier: "owner@example.test", outlet: "outlet-web-patan" },
  { identifier: "remote@example.test", outlet: "outlet-web-lalitpur" },
];

export const options = {
  stages: [
    { duration: "15s", target: 10 },
    { duration: "30s", target: 30 },
    { duration: "15s", target: 0 },
  ],
  thresholds: {
    ...PROVISIONAL_THRESHOLDS,
    checks: ["rate>0.99"],
  },
};

const bills = outlet => `${BASE_URL}/outlets/${outlet}/billing/bills?limit=30&compact=true`;
const floor = outlet => `${BASE_URL}/outlets/${outlet}/floor/tables`;

function expectScopedList(response) {
  return response.status === 200 &&
    response.json("status.success") === true &&
    Array.isArray(response.json("data"));
}

export function setup() {
  const password = __ENV.E2E_TEST_PASSWORD;
  const origin = __ENV.CAFE_POS_WEB_ORIGIN;
  if (!password || !origin) fail("Use the disposable fixture via scripts/test-postgres.mjs test:load.");
  return tenants.map(({ identifier, outlet }, index) => {
    const login = http.post(`${BASE_URL}/auth/login`, JSON.stringify({ identifier, password }), {
      headers: { "Content-Type": "application/json", Origin: origin },
      jar: new http.CookieJar(),
      tags: { name: "Fixture sign-in" },
    });
    const cookie = login.cookies.cafe_pos_session?.[0]?.value;
    if (login.status !== 200 || !cookie) fail("Could not sign in to the fixture test API.");
    const headers = { Cookie: `cafe_pos_session=${cookie}`, Origin: origin };
    const foreign = http.get(bills(tenants[(index + 1) % tenants.length].outlet), {
      headers, responseCallback: http.expectedStatuses(403, 404), tags: { name: "Foreign outlet denial" },
    });
    if (!check(foreign, { "foreign outlet denied": result => result.status === 403 || result.status === 404 })) {
      fail("Tenant isolation check failed.");
    }
    return { outlet, headers };
  });
}

export default function (sessions) {
  const { outlet, headers } = sessions[(__VU - 1) % sessions.length];
  const billing = http.get(bills(outlet), { headers, tags: { name: "Outlet bills" } });
  check(billing, { "own outlet bill list returned": expectScopedList });
  const layout = http.get(floor(outlet), { headers, tags: { name: "Outlet floor" } });
  check(layout, { "own outlet floor returned": response =>
    response.status === 200 && response.json("status.success") === true });
  // Model staff reading the response before opening the next screen.
  sleep(1);
}
