import { requireFeature } from "@/modules/subscriptions/entitlements/services/entitlements.service";
import { requireApprovedSaleTaxPolicy } from "@/modules/billing/taxes/services/tax-policy";
import { requireSaleCurrency } from "@/shared/money/currency";
import type { Request } from "express";
import { recordReviewEvent } from "@/modules/payments/recovery/repositories/recovery.repository";
import type { z } from "zod";
import { Problem } from "@/error/index";
import { newSlug } from "@/shared/resources/slug";
import { type DatabaseTransaction } from "@/infrastructure/database/transactions";
import { requirePermission } from "@/modules/access-control/services/auth-policy";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { billData, drawerForDelta, getBill } from "@/modules/billing/bills/services/bills.service";
import { refundInput, tenderInput } from "@/modules/payments/tenders/schema/tenders.schemas";
import { merchantPaymentScope, resolveGatewayConfig } from "@/modules/payments/gateways/gateway.registry";
import { isGatewayProvider } from "@/modules/payments/gateways/gateway.types";
import { maxPaisa } from "@/shared/validation/pos.schemas";
import { businessDate } from "@/shared/date/business-date";
import { KHALTI_MIN_AMOUNT_PAISA } from "@/modules/payments/services/payments.constants";
import { PaymentError } from "@/modules/payments/services/payment.errors";
import { readOutlet } from "@/modules/outlets/repositories/outlet-context.repository";

export async function addTender(
  db: DatabaseTransaction,
  actor: StaffSession,
  outletSlug: string,
  billSlug: string,
  input: z.infer<typeof tenderInput>,
  req?: Request,
) {
  const bill = await getBill(db, outletSlug, billSlug);
  const snapshot = billData(bill);
  if (bill.invoices || bill.version !== input.expectedVersion) {
    throw new Problem(409, "BILL_CHANGED", "Refresh this bill before recording a payment.");
  }
  if (input.amountPaisa > snapshot.availablePaisa) {
    throw new Problem(409, "TENDER_EXCEEDS_BALANCE", "The amount exceeds the available balance.");
  }
  const outlet = await readOutlet(db, outletSlug, actor.businessSlug);
  requireSaleCurrency(outlet.currency);
  requireApprovedSaleTaxPolicy(outlet.tax_enabled);
  const date = businessDate(outlet.time_zone);
  let change = 0;
  let drawerSlug: string | undefined;

  if (input.method === "cash") {
    requirePermission(actor, "payment.capture_cash");
    if (input.receivedPaisa < input.amountPaisa) {
      throw new Problem(400, "INSUFFICIENT_TENDER", "Cash received is less than the tender amount.");
    }
    change = input.receivedPaisa - input.amountPaisa;
    if (change && (input.amountPaisa !== snapshot.remainingPaisa || snapshot.totalPaisa + change > maxPaisa)) {
      throw new Problem(400, "INVALID_CHANGE", "Give change only on the final tender.");
    }
    await drawerForDelta(db, outletSlug, input.drawerSlug, date, input.amountPaisa);
    drawerSlug = input.drawerSlug;
  }

  if (input.method === "khalti" && input.amountPaisa < KHALTI_MIN_AMOUNT_PAISA) {
    throw new PaymentError("KHALTI_AMOUNT_TOO_LOW");
  }
  const pending = isGatewayProvider(input.method);
  if (pending) await requireFeature(db, actor.businessSlug, "digital_payments");
  const config = isGatewayProvider(input.method) ? await resolveGatewayConfig(db, outletSlug, input.method, true) : null;
  const slug = newSlug("tender");
  await db.resource_slugs.create({ data: { slug, kind: "tender" } });
  await db.billing_tenders.create({
    data: {
      slug,
      bill_slug: billSlug,
      outlet_slug: outletSlug,
      actor_slug: actor.userSlug,
      method: input.method,
      business_date: date,
      drawer_slug: drawerSlug,
      amount_paisa: input.amountPaisa,
      change_paisa: change,
      status: pending ? "pending" : "confirmed",
      confirmed_at: pending ? null : new Date(),
      reference: "reference" in input ? input.reference : undefined,
      provider_profile: config?.fingerprint,
      payment_currency: pending ? outlet.currency : undefined,
      merchant_scope: config ? merchantPaymentScope(config) : undefined,
    },
  });
  if (pending) await recordReviewEvent(db, { actor, req }, outletSlug, slug, "payment.attempt_created", {
    state: "created", amountMinor: input.amountPaisa, currency: outlet.currency, provider: input.method,
  });
  await db.bills.update({ where: { slug: billSlug }, data: { version: { increment: 1 } } });
  return { tenderSlug: slug, bill: billData(await getBill(db, outletSlug, billSlug)) };
}

export async function refundPayment(
  db: DatabaseTransaction,
  actor: StaffSession,
  outletSlug: string,
  receiptSlug: string,
  input: z.infer<typeof refundInput>,
) {
  const invoice = await db.invoices.findFirst({
    where: { slug: receiptSlug, orders: { outlet_slug: outletSlug } },
    include: { drawer_movements: true, billing_refunds: { where: { outlet_slug: outletSlug } } },
  });
  if (!invoice) throw new Problem(404, "RECEIPT_NOT_FOUND", "Receipt not found.");

  let method = "cash";
  let paid = invoice.total_paisa;
  if (invoice.bill_slug) {
    const tender = input.tenderSlug
      ? await db.billing_tenders.findFirst({
          where: { slug: input.tenderSlug, bill_slug: invoice.bill_slug, outlet_slug: outletSlug, status: "confirmed" },
        })
      : null;
    if (!tender) {
      throw new Problem(400, "REFUND_TENDER_REQUIRED", "Select a confirmed payment from this receipt.");
    }
    paid = tender.amount_paisa;
    method = tender.method;
  } else if (input.tenderSlug) {
    throw new Problem(400, "REFUND_TENDER_UNKNOWN", "This receipt has a single legacy cash payment.");
  }

  const previouslyRefunded =
    -(invoice.drawer_movements?.amount_paisa ?? 0)
    + invoice.billing_refunds.reduce(
        (sum, item) => sum + (item.tender_slug === (input.tenderSlug ?? null) ? item.amount_paisa : 0),
        0,
      );
  if (input.amountPaisa > paid - previouslyRefunded) {
    throw new Problem(409, "REFUND_EXCEEDS_BALANCE", "The refund exceeds the remaining tender amount.");
  }

  const outlet = await readOutlet(db, outletSlug, actor.businessSlug);
  const date = businessDate(outlet.time_zone);
  if (method === "cash") {
    if (!input.drawerSlug || !input.expectedDrawerVersion || input.reference) {
      throw new Problem(400, "REFUND_DRAWER_REQUIRED", "Select the drawer and confirm its current balance.");
    }
    await drawerForDelta(db, outletSlug, input.drawerSlug, date, -input.amountPaisa, input.expectedDrawerVersion);
  } else if (!input.reference || input.drawerSlug || input.expectedDrawerVersion) {
    throw new Problem(400, "REFUND_REFERENCE_REQUIRED", "Enter the verified external refund reference.");
  }

  const slug = newSlug("refund");
  await db.resource_slugs.create({ data: { slug, kind: "refund" } });
  await db.billing_refunds.create({
    data: {
      slug,
      invoice_slug: receiptSlug,
      tender_slug: input.tenderSlug,
      outlet_slug: outletSlug,
      actor_slug: actor.userSlug,
      drawer_slug: input.drawerSlug,
      business_date: date,
      method,
      amount_paisa: input.amountPaisa,
      reason: input.reason,
      reference: input.reference,
    },
  });
  return {
    slug,
    refundedPaisa: input.amountPaisa,
    method,
    remainingPaisa: paid - previouslyRefunded - input.amountPaisa,
  };
}
