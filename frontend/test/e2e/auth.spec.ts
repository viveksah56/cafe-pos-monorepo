import { test, expect, type Locator } from "@playwright/test";
import { roleEmail } from "../fixtures/auth.fixture";

async function fillFixturePassword(field: Locator) {
  try {
    await field.fill(process.env.E2E_TEST_PASSWORD!);
  } catch {
    throw new Error("Could not enter the generated fixture password.");
  }
}

test("protected deep links, invalid credentials, valid login, and logout", async ({ page }) => {
  await page.goto("/app/pos");
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.getByLabel("Email", { exact: true }).fill(roleEmail("cashier"));
  await page.getByLabel("Password", { exact: true }).fill("Wrong fixture password!");
  await page.getByRole("button", { name: /^Sign in$/i }).click();
  await expect(page.getByRole("alert")).toContainText(/password|credentials/i);
  await fillFixturePassword(page.getByLabel("Password", { exact: true }));
  await page.getByRole("button", { name: /^Sign in$/i }).click();
  await expect(page).toHaveURL(/\/app\/pos$/);
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  expect((await page.request.get("/api/v2/auth/session")).status()).toBe(401);
  await page.goto("/app/pos");
  await expect(page).toHaveURL(/\/sign-in$/);
});

test("a new owner selects a published plan and activates its trial", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByRole("tab", { name: "Create café" }).click();
  await page.getByLabel("Café / Business name").fill("New Browser Cafe");
  await page.getByLabel("Your full name").fill("New Fixture Owner");
  await page.getByLabel("Work email").fill("new-trial@example.test");
  await fillFixturePassword(page.getByLabel("Password (12+ characters)"));
  const plan = page.getByLabel("Subscription plan");
  await plan.click();
  await page.getByRole("option", { name: "Fixture plan · monthly · NPR 1.00" }).click();
  await page.getByRole("checkbox", { name: "Start a 7-day trial" }).check();
  await page.getByRole("button", { name: "Create café account" }).click();
  await expect(page).toHaveURL(/\/app\/dashboard$/);
  await page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: "Subscription", exact: true }).click();
  await expect(page.locator('[data-slot="badge"]').filter({ hasText: /^trialing$/ })).toBeVisible();
  await expect(page.getByText("Outlets limit reached.")).toBeVisible();
  await expect(page.getByText("Active staff limit reached.")).toBeVisible();
});
