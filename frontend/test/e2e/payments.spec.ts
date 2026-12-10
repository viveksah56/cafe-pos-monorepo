import { test, expect, type Page } from "@playwright/test";
import { api, authState, patan, testOrigin } from "../fixtures/auth.fixture";

test.use({ storageState: authState("cashier") });
const outlet = "/outlets/" + patan;

async function reserve(page: Page, method: "esewa" | "khalti", quantity = 1) {
  const created = await api<{ orderSlug: string; billSlugs: string[] }>(page.request, outlet + "/billing/counter-orders", 201, "POST", {
    expectedSubtotalPaisa: 12000 * quantity, items: [{ productSlug: "product-espresso-patan", quantity }],
  });
  const bill = outlet + "/billing/bills/" + created.billSlugs[0];
  const details = await api<{ version: number; totalPaisa: number }>(page.request, bill, 200);
  expect(details.totalPaisa).toBe(12000 * quantity);
  const { tenderSlug } = await api<{ tenderSlug: string }>(page.request, bill + "/tenders", 201, "POST", {
    method, expectedVersion: details.version, amountPaisa: details.totalPaisa,
  });
  await page.goto(outlet + "/billing?orderSlug=" + created.orderSlug);
  return { checkout: outlet + "/billing/tenders/" + tenderSlug + "/checkout", bill };
}

test("eSewa presents the bill amount as a QR and retains the pending balance", async ({ page }) => {
  const { bill } = await reserve(page, "esewa");
  await page.getByRole("button", { name: "Payment QR" }).click();
  const dialog = page.getByRole("dialog", { name: "Payment QR" });
  await expect(dialog.getByRole("img", { name: "eSewa checkout for NPR 120.00" })).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Open payment link" })).toHaveAttribute("href", new RegExp("^" + RegExp.escape(testOrigin + "/")));
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await page.getByRole("button", { name: "Verify status" }).click();
  await expect(page.getByText(/the amount remains reserved/i)).toBeVisible();
  const due = await api<{ pendingPaisa: number; collectedPaisa: number }>(page.request, bill, 200);
  expect(due).toMatchObject({ pendingPaisa: 12000, collectedPaisa: 0 });
});

test("a Khalti timeout moves the attempt to review and prevents opening a second checkout", async ({ page }) => {
  const { checkout } = await reserve(page, "khalti");
  await page.getByRole("button", { name: "Open Khalti checkout" }).click();
  const dialog = page.getByRole("dialog", { name: "Khalti checkout" });
  await expect(dialog.getByText(/payment provider timed out/i)).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Open Khalti", exact: true })).toBeDisabled();
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Review payment" }).click();
  await expect(page.getByText("Under review", { exact: true }).first()).toBeVisible();
  await api(page.request, checkout, 409, "POST", {});
});

test("a replayed provider return stays informational and leaves the bill unpaid", async ({ page, browser }) => {
  const { bill } = await reserve(page, "esewa");
  await page.getByRole("button", { name: "Payment QR" }).click();
  await expect(page.getByRole("dialog", { name: "Payment QR" }).getByRole("img")).toBeVisible();

  const customer = await browser.newContext({ baseURL: testOrigin });
  try {
    const returned = await customer.newPage();
    for (const query of ["?status=Completed&pidx=fixture-pidx&amount=12000", "?data=malformed-signature#unexpected", "?data=malformed-signature"]) {
      await returned.goto("/payment-return" + query);
      await expect(returned).toHaveURL(new URL("/payment-return", testOrigin).href);
      await expect(returned.getByText(/ask the cashier to verify/i)).toBeVisible();
    }
  } finally {
    await customer.close();
  }
  const current = await api<{ pendingPaisa: number; collectedPaisa: number; receipt: unknown }>(page.request, bill, 200);
  expect(current).toMatchObject({ pendingPaisa: 12000, collectedPaisa: 0, receipt: null });
});

test("eSewa verification unlocks the receipt for the exact collected amount", async ({ page }) => {
  const { bill } = await reserve(page, "esewa", 2);
  await page.getByRole("button", { name: "Payment QR" }).click();
  const qr = page.getByRole("dialog", { name: "Payment QR" });
  await expect(qr.getByRole("img", { name: "eSewa checkout for NPR 240.00" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(qr).toBeHidden();
  await page.getByRole("button", { name: "Verify status" }).click();
  await expect(page.getByText("eSewa payment verified.")).toBeVisible();
  await page.getByRole("button", { name: "Issue receipt" }).click();
  await expect(page.getByRole("dialog", { name: "Payment receipt" })).toContainText("NPR 240.00");
  const data = await api<{ collectedPaisa: number; pendingPaisa: number; remainingPaisa: number; receipt: { slug: string } }>(page.request, bill, 200);
  expect(data).toMatchObject({ collectedPaisa: 24000, pendingPaisa: 0, remainingPaisa: 0, receipt: { slug: expect.any(String) } });
});
