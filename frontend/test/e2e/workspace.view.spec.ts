import { test, expect } from "@playwright/test";
import { authState } from "../fixtures/auth.fixture";

test.use({ storageState: authState("cashier") });

test("cash counter fits the viewport and dialogs support keyboard focus and dismissal", async ({ page }) => {
  await page.goto("/app/pos");
  const search = page.getByRole("searchbox", { name: "Search menu" });
  await expect(search).toBeVisible();
  const toggle = page.getByRole("button", { name: "Toggle navigation" });
  await expect(toggle).toBeVisible();
  if ((page.viewportSize()?.width ?? 1200) < 768) {
    await toggle.click();
    await expect(page.getByRole("navigation", { name: "Workspace" })).toBeVisible();
    await page.keyboard.press("Escape");
  }
  await search.fill("Espresso");
  const product = page.getByRole("button", { name: "Add Espresso", exact: true });
  await product.focus();
  await product.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(product).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
});
