import { test, expect } from "@playwright/test";
import { api, authState, patan, thamel, remote, testOrigin, type Role } from "../fixtures/auth.fixture";

const cases: [Role, RegExp, string][] = [
  ["owner", /\/app\/dashboard$/, "Subscription"],
  ["cashier", /\/app\/pos$/, "Billing"],
  ["server", /\/waiter\/dashboard$/, "Dining floor"],
  ["manager", /\/app\/manager\/dashboard$/, "Daybook and drawer"],
  ["barista", /\/kitchen\/display$/, "Preparation board"],
  ["stock", /\/outlets\/outlet-web-patan\/inventory$/, "Purchasing"],
  ["admin", /\/platform-admin\/dashboard$/, "Subscriptions"],
];
for (const [role, path, link] of cases) {
  test.describe(role, () => {
    test.use({ storageState: authState(role) });
    test("lands on the assigned dashboard and shows authorized navigation", async ({ page }) => {
      await page.goto("/");
      await expect(page).toHaveURL(path);
      const nav = page.getByRole("navigation", { name: "Workspace" });
      await expect(nav.getByRole("link", { name: link, exact: true })).toBeVisible();
      if (role !== "admin") await expect(nav.getByRole("link", { name: "Platform overview" })).toHaveCount(0);
    });
  });
}

test.describe("cashier scope", () => {
  test.use({ storageState: authState("cashier") });
  test("deep links and direct requests respect role and outlet scope", async ({ page }) => {
    for (const path of ["/platform-admin/dashboard", "/platform-admin/subscription", `/outlets/${thamel}/billing`, `/outlets/${remote}/billing`]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: /workspace access required/i })).toBeVisible();
    }
    await api(page.request, "/platform/overview", 403);
    await api(page.request, `/outlets/${thamel}/billing/bills`, 404);
    await api(page.request, `/outlets/${patan}/billing/gateways/khalti`, 403, "PUT",
      { mode: "sandbox", merchantId: "forbidden-fixture", enabled: true });
  });
});

test("known foreign bill identifiers stay isolated and browser contexts do not share tenant state", async ({ browser }) => {
  const other = await browser.newContext({ baseURL: testOrigin, storageState: authState("remote") });
  const primary = await browser.newContext({ baseURL: testOrigin, storageState: authState("owner") });
  try {
    const created = await api<{ billSlugs: string[] }>(other.request, "/outlets/" + remote + "/billing/counter-orders", 201, "POST", {
      expectedSubtotalPaisa: 12000, items: [{ productSlug: "product-espresso-lalitpur", quantity: 1 }],
    });
    const foreignBill = created.billSlugs[0]!;
    await api(other.request, `/outlets/${remote}/billing/bills/${foreignBill}`, 200);
    await api(primary.request, `/outlets/${patan}/billing/bills/${foreignBill}`, 404);
    const page = await primary.newPage();
    await page.goto(`/outlets/${remote}/billing`);
    await expect(page.getByRole("heading", { name: /workspace access required/i })).toBeVisible();
    await page.goto(`/outlets/${thamel}/billing`);
    await expect(page.getByRole("heading", { name: /billing dashboard/i })).toBeVisible();
    await primary.clearCookies();
    await page.reload();
    await expect(page).toHaveURL(/\/sign-in$/);
  } finally { await primary.close(); await other.close(); }
});
