import { z } from "zod";
import { fiscalTotal, matchesFiscalValue } from "@/modules/billing/fiscal/services/fiscal-reconciliation.service";
import { fiscalSnapshotRequired } from "@/modules/billing/taxes/services/tax-policy";
import { Problem } from "@/error/index";
import { slugSchema } from "@/shared/validation/input";
import { type DatabaseTransaction } from "@/infrastructure/database/transactions";
import { paisa } from "@/shared/validation/pos.schemas";
import type { fiscal_documents } from "@/prisma/generated/client";

const pan = z.string().regex(/^\d{9}$/);
export const fiscalInput = z.strictObject({
  receiptSlug: slugSchema, refundSlug: slugSchema.optional(),
  sellerPan: pan, buyerPan: z.union([pan, z.literal("")]), buyerName: z.string().trim().min(1).max(160),
  fiscalYear: z.string().regex(/^\d{4}\.\d{3}$/),
  documentNumber: z.string().trim().regex(/^[A-Za-z0-9][A-Za-z0-9/.-]{0,49}$/),
  documentDate: z.string().regex(/^\d{4}\.(?:0[1-9]|1[0-2])\.(?:0[1-9]|[12]\d|3[0-2])$/),
  taxablePaisa: paisa, vatPaisa: paisa, exemptPaisa: paisa,
});

export async function stageFiscalDocument(db: DatabaseTransaction, outlet: string, input: z.infer<typeof fiscalInput>): Promise<never> {
  const invoice = await db.invoices.findFirst({
    where: { slug: input.receiptSlug, orders: { outlet_slug: outlet } },
    select: { slug: true },
  });
  if (!invoice) throw new Problem(404, "RECEIPT_NOT_FOUND", "Receipt not found.");
  if (input.refundSlug) {
    const refund = await db.billing_refunds.findFirst({
      where: { slug: input.refundSlug, invoice_slug: invoice.slug, outlet_slug: outlet },
      select: { slug: true },
    });
    if (!refund) throw new Problem(404, "REFUND_NOT_FOUND", "Refund not found on this receipt.");
  }
  throw fiscalSnapshotRequired();
}

export function cbmsPayload(
  document: fiscal_documents, timing: { realtime: boolean; clientTime: Date },
  original?: { number: string; reason: string },
) {
  if ((document.kind !== "invoice" && document.kind !== "credit_note") ||
      (document.kind === "credit_note") !== Boolean(original)) {
    throw new Problem(409, "FISCAL_SOURCE_MISMATCH", "The fiscal document requires a matching original invoice reference.");
  }
  const total = fiscalTotal(document);
  if (!matchesFiscalValue(document, total) || total === 0) {
    throw new Problem(409, "FISCAL_TOTAL_MISMATCH", "The fiscal amount is outside the supported range.");
  }
  return {
    seller_pan: document.seller_pan, buyer_pan: document.buyer_pan, buyer_name: document.buyer_name, fiscal_year: document.fiscal_year,
    ...(original ? {
      ref_invoice_number: original.number, credit_note_number: document.document_number, credit_note_date: document.document_date,
      reason_for_return: original.reason,
    } : { invoice_number: document.document_number, invoice_date: document.document_date }),
    total_sales: total / 100,
    taxable_sales_vat: document.taxable_paisa / 100, vat: document.vat_paisa / 100,
    tax_exempted_sales: document.exempt_paisa / 100,
    excisable_amount: 0, excise: 0, taxable_sales_hst: 0, hst: 0, amount_for_esf: 0, esf: 0, export_sales: 0,
    isrealtime: timing.realtime, datetimeClient: timing.clientTime.toISOString(),
  };
}

export async function sendCbms(
  kind: "invoice" | "credit_note", payload: ReturnType<typeof cbmsPayload>, credentials: { username: string; password: string }, fetcher: typeof fetch,
) {
  if ((kind === "credit_note") !== ("credit_note_number" in payload && payload.credit_note_number !== undefined)) {
    throw new Problem(409, "FISCAL_SOURCE_MISMATCH", "The CBMS route does not match the document type.");
  }
  const endpoint = kind === "credit_note" ? "billreturn" : "bill";
  try {
    const response = await fetcher("https://cbapi.ird.gov.np/api/" + endpoint, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(6500), headers: {
        Accept: "application/json", "Content-Type": "application/json",
      }, body: JSON.stringify({ ...payload, username: credentials.username, password: credentials.password }),
    });
    if (!response.ok) return null;
    const result = (await response.text()).trim();
    const code = /^(?:100|101|102|103|104|105|200)$/.test(result) ? Number(result)
      : /^"(?:100|101|102|103|104|105|200)"$/.test(result) ? Number(result.slice(1, -1)) : null;
    return code === 105 && kind !== "credit_note" ? null : code;
  } catch {
    return null;
  }
}
