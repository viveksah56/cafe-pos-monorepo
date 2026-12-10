import { newSlug } from "@/shared/resources/slug";
import { saleCurrency } from "@/shared/money/currency";
import { Problem } from "@/error/app.error";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import type { subscription_invoices } from "@/prisma/generated/client";
import { recordSubscriptionEvent, type Subscription, type SubscriptionActor } from "../../repositories/subscriptions.repository.js";
import { invoiceAmounts, type PlatformInvoicePolicy } from "./subscription-policy.js";

export function invoiceData(invoice: subscription_invoices) {
  return {
    slug: invoice.slug, invoiceNumber: invoice.invoice_number, status: invoice.status,
    priceSlug: invoice.price_slug, purpose: invoice.purpose, currency: invoice.currency,
    subtotalMinor: invoice.subtotal_minor, taxMinor: invoice.tax_minor, totalMinor: invoice.total_minor,
    createdAt: invoice.created_at.toISOString(), dueAt: invoice.due_at?.toISOString() ?? null,
    paidAt: invoice.paid_at?.toISOString() ?? null, receiptNumber: invoice.receipt_number,
  };
}

export async function issueSubscriptionInvoice(
  db: DatabaseTransaction, subscription: Subscription, policy: PlatformInvoicePolicy, actor: SubscriptionActor,
  purpose: "activation" | "renewal", now: Date,
) {
  const price = subscription.next_price ?? subscription.price;
  const existing = await db.subscription_invoices.findFirst({
    where: { subscription_slug: subscription.slug, business_slug: subscription.business_slug, status: "open" },
  });
  if (existing) {
    if (existing.price_slug !== price.slug || existing.purpose !== purpose ||
        (purpose === "renewal" && existing.period_start?.getTime() !== subscription.period_end?.getTime())) {
      throw new Problem(409, "SUBSCRIPTION_PAYMENT_PENDING", "Resolve the existing platform invoice before issuing another.");
    }
    return existing;
  }
  const slug = newSlug("subscription-invoice");
  const amounts = invoiceAmounts(price.amount_minor, policy);
  await db.business_subscriptions.update({ where: { slug: subscription.slug }, data: { updated_at: now } });
  const invoice = await db.subscription_invoices.create({
    data: {
      slug, invoice_number: "S-" + slug.slice("subscription-invoice-".length).toUpperCase(), subscription_slug: subscription.slug,
      business_slug: subscription.business_slug, price_slug: price.slug, purpose, currency: saleCurrency, status: "open",
      subtotal_minor: amounts.subtotalMinor, tax_minor: amounts.taxMinor, total_minor: amounts.totalMinor,
      tax_basis_points: policy.taxBasisPoints, policy_reference: policy.reference,
      period_start: purpose === "renewal" ? subscription.period_end : null,
      due_at: purpose === "renewal" ? subscription.period_end : null, created_at: now,
    },
  });
  await recordSubscriptionEvent(db, subscription, actor, "invoice_issued", subscription.status, { invoiceSlug: slug, purpose });
  return invoice;
}

export function voidUnstartedInvoices(db: DatabaseTransaction, businessSlug: string, purpose?: "renewal") {
  return db.subscription_invoices.updateMany({
    where: { business_slug: businessSlug, purpose, status: "open", payments: { none: { status: { not: "failed" } } } },
    data: { status: "void" },
  });
}
