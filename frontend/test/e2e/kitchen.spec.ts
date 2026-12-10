import { test, expect } from "@playwright/test";
import { authState, patan, testOrigin } from "../fixtures/auth.fixture";

test.use({ storageState: authState("server") });

test("waiter submits a dine-in order that the barista starts and marks ready", async ({ browser, page }) => {
  await page.goto("/outlets/" + patan + "/floor");
  const table = page.locator('[data-slot="card"]').filter({ has: page.getByText("Table 1", { exact: true }) }).last();
  await table.getByRole("button", { name: "Take order" }).click();
  const round = page.getByRole("dialog", { name: /take order.*table 1/i });
  await round.getByRole("button", { name: /^Iced Lemon Tea\b/ }).click();
  await page.getByRole("dialog", { name: "Iced Lemon Tea" }).getByRole("button", { name: /^Add (?:\d+ )?to order\b/i }).click();
  const sent = page.waitForResponse(response => response.request().method() === "POST" && response.url().endsWith("/floor/tables/table-patan-1/orders"));
  await round.getByRole("button", { name: "Send to preparation" }).click();
  expect((await sent).status()).toBe(201);
  await expect(round).toBeHidden();

  const context = await browser.newContext({ baseURL: testOrigin, storageState: authState("barista") });
  try {
    const prep = await context.newPage();
    await prep.goto("/outlets/" + patan + "/prep");
    const ticket = (lane: string) => prep.getByRole("region", { name: lane, exact: true })
      .getByRole("article").filter({ hasText: "Iced Lemon Tea" });
    await ticket("New").getByRole("button", { name: "Start prep" }).click();
    await ticket("Preparing").getByRole("button", { name: "Mark ready" }).click();
    await expect(ticket("Ready")).toBeVisible();
  } finally { await context.close(); }
});
