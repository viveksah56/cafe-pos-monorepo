import { test, expect } from "@playwright/test";
import { api, authState, patan, testOrigin } from "../fixtures/auth.fixture";

const outlet = "/outlets/" + patan;
test.describe("cash register", () => {
  test.use({ storageState: authState("cashier") });
  test("opens drawer, takes a keyboard-assisted cash sale, and persists its receipt", async ({ page }) => {
    await page.goto("/app/pos");
    await page.getByRole("button", { name: "Open drawer", exact: true }).click();
    const drawer = page.getByRole("dialog", { name: "Open drawer" });
    await drawer.getByLabel("Opening cash (NPR)").fill("500");
    await drawer.getByLabel("Opening cash (NPR)").press("Enter");
    await expect(drawer).toBeHidden();
    const search = page.getByRole("searchbox", { name: "Search menu" });
    await search.fill("Espresso");
    await search.press("Tab");
    const product = page.getByRole("button", { name: "Add Espresso", exact: true });
    await product.focus();
    await product.press("Enter");
    const productDialog = page.getByRole("dialog");
    await productDialog.getByRole("button", { name: /^Add 1 to order\b/i }).click();
    await page.getByRole("button", { name: "Increase Espresso quantity" }).click();
    await page.getByLabel("Cash received (NPR)").fill("300");
    await page.getByRole("button", { name: "Review cash sale" }).click();
    const sale = page.getByRole("dialog", { name: "Record cash sale" });
    await expect(sale).toContainText("NPR 240.00");
    const response = page.waitForResponse(r => r.request().method() === "POST" && r.url().endsWith("/counter/sales"));
    await sale.getByRole("button", { name: "Confirm cash sale" }).click();
    const committed = await response;
    expect(committed.status()).toBe(201);
    const { data } = await committed.json();
    expect(data).toMatchObject({ currency: "NPR", totalPaisa: 24000, tenderedPaisa: 30000, changePaisa: 6000 });
    const receipt = page.getByRole("dialog", { name: "Cash receipt" });
    await expect(receipt).toContainText(data.number);
    const persisted = await api<{ totalPaisa: number; changePaisa: number }>(page.request, outlet + "/counter/receipts/" + data.slug, 200);
    expect(persisted.totalPaisa).toBe(data.totalPaisa);
    expect(persisted.changePaisa).toBe(6000);
    const manager = await page.context().browser()!.newContext({
      baseURL: testOrigin, storageState: authState("manager"),
    });
    try {
      const report = await manager.newPage();
      await report.goto(outlet + "/reports");
      const totals = report.getByRole("definition").filter({ hasText: "NPR 240.00" });
      await expect(totals.first()).toBeVisible();
      await expect(report.getByRole("table", { name: "Daily cash sales" })).toBeVisible();
    } finally { await manager.close(); }
  });
});

test.describe("owner and platform", () => {
  test.use({ storageState: authState("admin") });
  test("suspends and reactivates a test tenant and opens subscription administration", async ({ page }) => {
    await page.goto("/platform-admin/dashboard");
    const tenant = page.getByText("Remote Cafe", { exact: true });
    await expect(tenant).toBeVisible();
    const row = page.locator('[data-slot="card"]').filter({ has: tenant }).last();
    await row.getByRole("button", { name: "Suspend" }).click();
    await expect(row.getByRole("button", { name: "Activate" })).toBeVisible();
    await row.getByRole("button", { name: "Activate" }).click();
    await expect(row.getByRole("button", { name: "Suspend" })).toBeVisible();
    await page.getByRole("link", { name: "Subscriptions", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Platform subscriptions" })).toBeVisible();
    await expect(page.getByText("Fixture plan", { exact: true })).toBeVisible();
  });
});

test.describe("inventory", () => {
  test.use({ storageState: authState("stock") });
  test("updates ingredient stock and opens procurement without platform privileges", async ({ page }) => {
    await page.goto(outlet + "/inventory");
    const ingredient = page.getByRole("row", { name: /Coffee beans/ });
    await ingredient.getByRole("button", { name: "Count", exact: true }).click();
    const count = page.getByRole("dialog", { name: "Record stock count" });
    await count.getByLabel("Counted quantity (g)").fill("4999");
    await count.getByLabel("Reason").fill("Fixture physical count");
    await count.getByRole("button", { name: "Record stock count", exact: true }).click();
    await expect(count).toBeHidden();
    await expect(ingredient.getByRole("cell", { name: "4999 g" })).toBeVisible();
    await ingredient.getByRole("button", { name: "History" }).click();
    await expect(page.getByRole("table", { name: "Ingredient movements" })).toContainText("Fixture physical count");
    await page.getByRole("link", { name: "Purchasing", exact: true }).click();
    await expect(page.getByRole("button", { name: "Create purchase order" })).toBeVisible();
    await api(page.request, "/platform/overview", 403);
  });
});
