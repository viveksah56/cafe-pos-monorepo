import { saleCurrency } from "@/shared/money/currency";
import { Problem } from "@/error/index";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import { isoDate } from "@/shared/date/business-date";

export async function readReceipt(db: DatabaseTransaction, outletSlug: string, receiptSlug: string) {
  const invoice = await db.invoices.findFirst({
    where: { slug: receiptSlug, orders: { outlet_slug: outletSlug } },
    include: {
      drawer_movements: { select: { amount_paisa: true } },
      billing_refunds: { where: { outlet_slug: outletSlug }, orderBy: { created_at: "asc" }, select: { slug: true, amount_paisa: true, method: true, tender_slug: true, reason: true, created_at: true } },
      orders: { include: { outlets: { select: { name: true } }, order_lines: { orderBy: { position: "asc" } } } },
      bills: { include: { bill_items: true, billing_tenders: { where: { status: "confirmed", outlet_slug: outletSlug }, orderBy: { created_at: "asc" } } } },
    },
  });
  if (!invoice) throw new Problem(404, "RECEIPT_NOT_FOUND", "Receipt not found");
  const bill = invoice.bills;
  const refundedPaisa = (-(invoice.drawer_movements?.amount_paisa ?? 0)) +
    invoice.billing_refunds.reduce((sum, refund) => sum + refund.amount_paisa, 0);
  const quantities = new Map(bill?.bill_items.map((item) => [item.line_slug, item.quantity]));
  const lines = invoice.orders.order_lines.filter((line) => !bill || quantities.has(line.slug));
  return {
    slug: invoice.slug, number: invoice.number, orderSlug: invoice.order_slug, orderNumber: invoice.orders.number,
    outletName: invoice.orders.outlets.name, businessDate: isoDate(invoice.outlet_date ?? invoice.orders.business_date),
    currency: saleCurrency, refunded: refundedPaisa > 0 && refundedPaisa === invoice.total_paisa, refundedPaisa, issuedAt: invoice.issued_at.toISOString(),
    totalPaisa: invoice.total_paisa, tenderedPaisa: invoice.tendered_paisa, changePaisa: invoice.tendered_paisa - invoice.total_paisa,
    billSlug: invoice.bill_slug, subtotalPaisa: bill?.subtotal_paisa ?? invoice.total_paisa, discountPaisa: bill?.discount_paisa ?? 0,
    chargePaisa: bill?.charge_paisa ?? 0,
    tenders: bill?.billing_tenders.map((entry) => ({
      slug: entry.slug, method: entry.method, amountPaisa: entry.amount_paisa, reference: entry.reference,
    })) ?? [],
    refunds: invoice.billing_refunds.map((entry) => ({
      slug: entry.slug, method: entry.method, amountPaisa: entry.amount_paisa, tenderSlug: entry.tender_slug,
      reason: entry.reason, createdAt: entry.created_at.toISOString(),
    })),
    items: lines.map((line) => ({
      slug: line.slug, name: line.name, variant: line.variant, modifierNames: line.extra_names,
      quantity: quantities.get(line.slug) ?? line.quantity, unitPaisa: line.unit_paisa,
    })),
  };
}
