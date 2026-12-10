import { expect, test, type Page } from "@playwright/test";
import { ROUTES } from "../../src/app/router/routes";
import { outletWorkspaceModes } from "../../src/app/router/outlet-navigation";
import { authState, patan, type Role } from "../fixtures/auth.fixture";

type RouteCheck = { path: string; expectedPath?: string; capture?: string };

const publicPages: RouteCheck[] = [
  { path: ROUTES.SIGN_IN, capture: "sign-in" },
  { path: ROUTES.PRICING, capture: "pricing" },
  { path: ROUTES.GUEST_MENU },
  { path: ROUTES.GUEST_TRACK },
  { path: ROUTES.CUSTOMER_CHECKOUT },
  { path: ROUTES.PAYMENT_RETURN + "?status=fixture", expectedPath: ROUTES.PAYMENT_RETURN },
  { path: ROUTES.ACCEPT_INVITATION },
  { path: ROUTES.RESET_PASSWORD },
];

const tenantPages: RouteCheck[] = [
  { path: ROUTES.OWNER_DASHBOARD, capture: "owner-overview" },
  { path: ROUTES.OUTLETS },
  { path: ROUTES.SUBSCRIPTION },
  { path: ROUTES.CUSTOMERS },
  { path: ROUTES.ACCOUNT_SECURITY },
  { path: ROUTES.STAFF },
  { path: ROUTES.REPORTS },
  { path: ROUTES.AUDIT },
  { path: ROUTES.UNAUTHORIZED, capture: "access-required" },
  { path: ROUTES.ROOT, expectedPath: ROUTES.OWNER_DASHBOARD },
  { path: "/unregistered-route", expectedPath: ROUTES.OWNER_DASHBOARD },
  { path: `/outlets/${patan}` },
];

const platformPages: RouteCheck[] = [
  ...Object.values(ROUTES).filter((path) => path.startsWith("/platform-admin/"))
    .map((path) => ({ path, capture: path === ROUTES.PLATFORM_ADMIN_DASHBOARD ? "platform-overview" : undefined })),
  { path: "/platform-admin/subscription", expectedPath: ROUTES.PLATFORM_SUBSCRIPTIONS },
];

const specializedPages: { role: Role; route: RouteCheck }[] = [
  { role: "manager", route: { path: ROUTES.MANAGER_DASHBOARD, capture: "shift-overview" } },
  { role: "cashier", route: { path: ROUTES.CASHIER_POS, capture: "cash-counter" } },
  { role: "server", route: { path: ROUTES.WAITER_DASHBOARD, capture: "waiter" } },
  { role: "barista", route: { path: ROUTES.KITCHEN_DISPLAY, capture: "kitchen" } },
];

const outletPages = outletWorkspaceModes.map((mode): RouteCheck => ({
  path: `/outlets/${patan}/${mode}`,
  capture: ["floor", "billing", "inventory"].includes(mode) ? mode : undefined,
}));

async function checkRoute(page: Page, route: RouteCheck) {
  const result = await page.goto(route.path);
  expect(result?.ok(), route.path).toBe(true);
  await expect.poll(() => new URL(page.url()).pathname).toBe(route.expectedPath ?? route.path);
  await expect(page.getByRole("heading").first(), route.path).toBeVisible();
  if (route.expectedPath === ROUTES.PAYMENT_RETURN) {
    expect(new URL(page.url()).search).toBe("");
  }
  await expect.poll(
    () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    { message: `${route.path} should fit the viewport` },
  ).toBeLessThanOrEqual(2);
  if (route.capture) {
    await page.screenshot({ path: test.info().outputPath(route.capture + ".png"), animations: "disabled" });
  }
}

for (const viewport of [{ width: 1440, height: 980 }, { width: 390, height: 844 }]) {
  test.describe(`route layout at ${viewport.width}px`, () => {
    test.use({ viewport });

    for (const [role, group, entries] of [
      [undefined, "public", publicPages],
      ["owner", "tenant", tenantPages],
      ["owner", "outlet service", outletPages.slice(0, 9)],
      ["owner", "outlet finance and equipment", outletPages.slice(9)],
      ["admin", "platform administration", platformPages],
    ] as const) {
      test(group, async ({ browser, baseURL }) => {
        test.setTimeout(75_000);
        const context = await browser.newContext({ baseURL, viewport, storageState: role ? authState(role) : undefined });
        try {
          const page = await context.newPage();
          for (const route of entries) {
            await test.step(route.path, () => checkRoute(page, route));
          }
        } finally {
          await context.close();
        }
      });
    }

    for (const { role, route } of specializedPages) {
      test(role + " dashboard", async ({ browser, baseURL }) => {
        const context = await browser.newContext({ baseURL, viewport, storageState: authState(role) });
        try {
          await checkRoute(await context.newPage(), route);
        } finally {
          await context.close();
        }
      });
    }
  });
}
