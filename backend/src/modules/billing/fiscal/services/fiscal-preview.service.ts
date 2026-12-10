import { prisma } from "../../../../infrastructure/database/client.js";
import { Problem } from "@/error/index";
import { fiscalDisplayStatus, fiscalTotal, fitsOriginalFiscalValue, matchesFiscalValue } from "@/modules/billing/fiscal/services/fiscal-reconciliation.service";
import { readReceipt } from "@/modules/billing/receipts/services/receipts.service";

export async function readFiscalPreview(outlet: string, slug: string) {
  const document = await prisma.fiscal_documents.findFirst({
    where: { outlet_slug: outlet, slug, invoices: { orders: { outlet_slug: outlet } } },
    select: {
      slug: true, kind: true, document_number: true, document_date: true, fiscal_year: true,
      seller_pan: true, buyer_pan: true, buyer_name: true, invoice_slug: true, status: true,
      taxable_paisa: true, vat_paisa: true, exempt_paisa: true, submitted_at: true, cbms_code: true,
      created_at: true, users: { select: { name: true } },
      outlets: {
        select: {
          name: true, time_zone: true, receipt_header: true, receipt_footer: true,
          businesses: { select: { name: true } },
        }
      },
      billing_refunds: { select: { outlet_slug: true, invoice_slug: true, reason: true, slug: true, method: true, amount_paisa: true } },
    },
  });
  if (!document) throw new Problem(404, "FISCAL_NOT_FOUND", "Fiscal document not found.");
  const [receipt, original] = await Promise.all([
    readReceipt(prisma, outlet, document.invoice_slug),
    document.kind === "credit_note" ? prisma.fiscal_documents.findFirst({
      where: { outlet_slug: outlet, invoice_slug: document.invoice_slug, kind: "invoice", refund_slug: null },
      select: { slug: true, document_number: true, document_date: true, seller_pan: true, taxable_paisa: true, vat_paisa: true, exempt_paisa: true },
    }) : null,
  ]);
  const candidate = document.billing_refunds;
  const refund = candidate?.outlet_slug === outlet && candidate.invoice_slug === document.invoice_slug ? candidate : null;
  const balanced = document.kind === "invoice" ? candidate === null && matchesFiscalValue(document, receipt.totalPaisa)
    : document.kind === "credit_note" && refund !== null && original !== null &&
      matchesFiscalValue(document, refund.amount_paisa) && fitsOriginalFiscalValue(document, original, document.seller_pan, receipt.totalPaisa);
  return {
    integrity: balanced ? "matched" as const : "requires_review" as const,
    slug: document.slug,
    kind: document.kind === "credit_note" ? "credit_note" as const : "invoice" as const,
    number: document.document_number,
    date: document.document_date,
    fiscalYear: document.fiscal_year,
    createdAt: document.created_at.toISOString(),
    preparedBy: document.users.name,
    issuer: {
      name: document.outlets.businesses.name,
      outlet: document.outlets.name,
      pan: document.seller_pan,
      timeZone: document.outlets.time_zone,
      header: document.outlets.receipt_header,
      footer: document.outlets.receipt_footer,
    },
    buyer: { name: document.buyer_name, pan: document.buyer_pan || null },
    totals: {
      taxablePaisa: document.taxable_paisa, vatPaisa: document.vat_paisa, exemptPaisa: document.exempt_paisa,
      totalPaisa: fiscalTotal(document),
    },
    cbms: { status: fiscalDisplayStatus(document.status, document.cbms_code), code: document.cbms_code, submittedAt: document.submitted_at?.toISOString() ?? null },
    receipt,
    original: original ? { slug: original.slug, number: original.document_number, date: original.document_date } : null,
    refund: refund ? { slug: refund.slug, method: refund.method, reason: refund.reason, amountPaisa: refund.amount_paisa } : null,
    referenceCode: "cafepos:fiscal:" + document.slug,
  };
}

export type FiscalPreview = Awaited<ReturnType<typeof readFiscalPreview>>;