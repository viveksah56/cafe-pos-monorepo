import assert from "node:assert/strict";
import { test } from "node:test";
import { cbmsPayload, sendCbms } from "@/modules/billing/fiscal/services/fiscal.service";
import { fiscalDisplayStatus, fitsOriginalFiscalValue, matchesFiscalValue } from "@/modules/billing/fiscal/services/fiscal-reconciliation.service";
import type { fiscal_documents } from "@/prisma/generated/client";

const sale: fiscal_documents = {
  slug: "fiscal-fixture", outlet_slug: "outlet-fixture", invoice_slug: "receipt-fixture", refund_slug: null,
  created_by: "user-fixture", seller_pan: "123456789", buyer_pan: "", buyer_name: "Fixture",
  fiscal_year: "2083.084", document_number: "FIX-1", document_date: "2083.08.10", kind: "invoice",
  taxable_paisa: 10301, vat_paisa: 1005, exempt_paisa: 78, status: "queued",
  cbms_code: null, submitted_at: null, created_at: new Date(0), resource_kind: "fiscal",
};
const timing = { realtime: true, clientTime: new Date("2026-11-29T08:00:00Z") };
const credentials = { username: "fixture-only-user", password: "fixture-only-password" };

test("CBMS payload uses exact saved paisa and explicit timing for invoice and return", () => {
  const invoice = cbmsPayload(sale, timing);
  assert.ok("invoice_number" in invoice);
  assert.deepEqual([invoice.invoice_number, invoice.invoice_date, invoice.total_sales, invoice.taxable_sales_vat, invoice.vat, invoice.tax_exempted_sales],
    ["FIX-1", "2083.08.10", 113.84, 103.01, 10.05, 0.78]);
  assert.equal(invoice.isrealtime, true);
  assert.equal(invoice.datetimeClient, "2026-11-29T08:00:00.000Z");
  assert.ok(!Object.hasOwn(invoice, "username") && !Object.hasOwn(invoice, "password"));
  const credit = { ...sale, kind: "credit_note", document_number: "CREDIT-1", taxable_paisa: 1000, vat_paisa: 100, exempt_paisa: 0 };
  const returned = cbmsPayload(credit, timing, { number: invoice.invoice_number!, reason: "Fixture return" });
  assert.ok("credit_note_number" in returned);
  assert.equal(returned.ref_invoice_number, "FIX-1");
  assert.equal(returned.credit_note_number, "CREDIT-1");
  assert.equal(returned.total_sales, 11);
  assert.throws(() => cbmsPayload(credit, timing), { code: "FISCAL_SOURCE_MISMATCH" });
  assert.throws(() => cbmsPayload({ ...sale, taxable_paisa: -1 }, timing), { code: "FISCAL_TOTAL_MISMATCH" });
});

test("CBMS accepts only a complete documented response; duplicate or rejected codes remain distinct", async () => {
  const invoice = cbmsPayload(sale, timing);
  const send = (body: string, status = 200) => sendCbms("invoice", invoice, credentials, async () => new Response(body, { status }));
  assert.equal(await send("200"), 200);
  assert.equal(await send('"200"'), 200);
  for (const code of [100, 101, 102, 103, 104]) assert.equal(await send(String(code)), code);
  for (const body of ['"200', '200"', '{"code":200}', '200 extra', '105', '']) assert.equal(await send(body), null);
  assert.equal(await send("200", 503), null);
  assert.equal(await sendCbms("invoice", invoice, credentials, async () => {
    throw new DOMException("Simulated timeout", "TimeoutError");
  }), null);
  assert.equal(fiscalDisplayStatus("acknowledged", 101), "review");
  assert.equal(fiscalDisplayStatus("acknowledged", null), "review");
  assert.equal(fiscalDisplayStatus("acknowledged", 200), "acknowledged");
  assert.equal(fiscalDisplayStatus("review", 200), "review");
});

test("fiscal export reconciliation checks exact totals and caps credit components", () => {
  assert.equal(matchesFiscalValue(sale, 11384), true);
  assert.equal(matchesFiscalValue(sale, 11383), false);
  assert.equal(fitsOriginalFiscalValue({ taxable_paisa: 100, vat_paisa: 1006, exempt_paisa: 0 }, sale, sale.seller_pan, 11384), false);
  assert.equal(fitsOriginalFiscalValue({ taxable_paisa: 100, vat_paisa: 10, exempt_paisa: 0 }, sale, "987654321", 11384), false);
  assert.equal(fitsOriginalFiscalValue({ taxable_paisa: 100, vat_paisa: 10, exempt_paisa: 0 }, sale, sale.seller_pan, 11384), true);
});
