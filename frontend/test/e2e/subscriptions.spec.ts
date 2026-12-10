import { test, expect } from "@playwright/test";
import { api, authState, trial } from "../fixtures/auth.fixture";

test.use({ storageState: authState("trial") });

test("an expired trial retains subscription history but cannot accept a sale", async ({ page }) => {
  await page.goto("/app/subscription");
  await expect(page.getByRole("heading", { name: "Subscription", exact: true })).toBeVisible();
  await expect(page.getByText("Fixture plan", { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/your subscription has ended/i).first()).toBeVisible();
  await expect(page.getByText("expired", { exact: true })).toBeVisible();
  await expect(page.getByText(/online payment is unavailable/i)).toBeVisible();
  await expect(page.getByRole("table", { name: "Subscription invoices" })).toBeVisible();
  await api(page.request, "/businesses/business-web-trial/subscription/invoices", 200);
  await api(page.request, "/outlets/" + trial + "/billing/counter-orders", 403, "POST", {
    expectedSubtotalPaisa: 12000, items: [{ productSlug: "product-espresso-kirtipur", quantity: 1 }],
  });
});
