import { expect, test } from "@playwright/test";
import { authState, patan } from "../fixtures/auth.fixture";

test.use({ storageState: authState("finance") });

test("historical credit notes remain readable while mismatched exports and new issuance are blocked", async ({ page }) => {
  const path = "/outlets/" + patan + "/billing/fiscal";
  const slug = "fiscal-credit-fixture";
  const summary = {
    slug, kind: "credit_note", number: "CN-42", date: "2083.08.12", status: "review",
    taxablePaisa: 885, vatPaisa: 116, exemptPaisa: 0, cbmsCode: 101, submittedAt: null, receipt: "R-38",
  };
  const document = {
    ...summary, integrity: "requires_review", fiscalYear: "2083.084",
    preparedBy: "Fixture finance", createdAt: "2026-11-29T08:00:00Z",
    issuer: { name: "Fixture Cafe", outlet: "Patan", pan: "123456789", timeZone: "Asia/Kathmandu", header: null, footer: null },
    buyer: { name: "Fixture buyer", pan: null },
    totals: { taxablePaisa: 885, vatPaisa: 116, exemptPaisa: 0, totalPaisa: 1001 },
    cbms: { status: "review", code: 101, submittedAt: null },
    receipt: { number: "R-38", orderNumber: "38", issuedAt: "2026-11-29T08:00:00Z",
      totalPaisa: 12000, subtotalPaisa: 12000, tenders: [], items: [], changePaisa: 0, tenderedPaisa: 12000 },
    original: { slug: "fiscal-original", number: "TI-38", date: "2083.08.10" },
    refund: { slug: "refund-fixture", amountPaisa: 1000, method: "cash", reason: "Partial return" },
    referenceCode: "cafepos:fiscal:" + slug,
  };
  const envelope = (data: unknown, meta: object = {}) => ({
    data, status: { success: true, code: "REQUEST_SUCCEEDED", message: "Success" },
    meta: { requestId: "req-fiscal-view", timestamp: "2026-11-29T08:00:00.000Z", ...meta },
  });
  await page.route("**/api/v2" + path, route => route.fulfill({
    json: envelope([summary], { liveEnabled: false, preparationEnabled: false }),
  }));
  await page.route("**/api/v2" + path + "/" + slug, route => route.fulfill({ json: envelope(document) }));
  await page.goto("/outlets/" + patan + "/fiscal");
  await expect(page.getByText("CBMS submission disabled")).toBeVisible();
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  const preview = page.getByRole("region", { name: "Fiscal invoice and receipt" });
  await expect(preview.getByRole("heading", { name: "Credit note CN-42" })).toBeVisible();
  await expect(preview.getByRole("alert")).toContainText("PDF export is unavailable");
  await expect(preview.getByRole("button", { name: "Download 80 mm PDF" })).toBeDisabled();
  await expect(preview.getByRole("button", { name: "Download A4 PDF" })).toBeDisabled();
  await expect(preview.getByRole("article", { name: "Fiscal document preview" })).toContainText("NPR 10.01");
  await preview.getByRole("tab", { name: "Source receipt" }).click();
  await expect(preview.getByRole("article", { name: "Source receipt preview" })).toContainText("NPR 120.00");
  await expect(page.getByRole("button", { name: "Prepare fiscal document" })).toHaveCount(0);
});
