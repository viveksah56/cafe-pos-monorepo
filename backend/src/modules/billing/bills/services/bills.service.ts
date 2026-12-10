import { paymentState, reviewReason } from "@/modules/payments/recovery/types/recovery.types";
import { isGatewayProvider } from "@/modules/payments/gateways/gateway.types";
import { allocatePaisa, checkedPaisa, minorUnits } from "@/shared/money/arithmetic";
import type { z } from "zod";
import { Problem } from "@/error/index";
import { newSlug } from "@/shared/resources/slug";
import { type DatabaseTransaction } from "@/infrastructure/database/transactions";
import { requirePermission } from "@/modules/access-control/services/auth-policy";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { billInput } from "@/modules/billing/bills/schema/billing.schemas";
import { maxPaisa } from "@/shared/validation/pos.schemas";
import { businessDate, isoDate } from "@/shared/date/business-date";
import { cashExpected, scopedDrawer } from "@/modules/cash-register/services/drawer.service";
import { ensureOutletCanCharge, readOutlet } from "@/modules/outlets/repositories/outlet-context.repository";
import { readReceipt } from "@/modules/billing/receipts/services/receipts.service";
import type { Prisma } from "@/prisma/generated/client";

export const billList = (outletSlug: string) => ({
  orders: { select: { number: true, table_slug: true, channel: true, business_date: true } },
  billing_tenders: { where: { outlet_slug: outletSlug }, select: { status: true, amount_paisa: true } },
  invoices: { select: { slug: true, number: true } },
} satisfies Prisma.billsInclude);

export const billDetail = (outletSlug: string) => ({
  ...billList(outletSlug),
  billing_tenders: {
    where: { outlet_slug: outletSlug },
    orderBy: [{ created_at: "asc" }, { slug: "asc" }],
    select: {
      slug: true, method: true, status: true, amount_paisa: true, change_paisa: true, reference: true,
      checkout_state: true, checkout_started_at: true, checkout_expires_at: true, review_reason: true,
    },
  },
  bill_items: {
    include: { order_lines: true }, orderBy: { order_lines: { position: "asc" } },
  },
} satisfies Prisma.billsInclude);

export function billSummary(bill: Prisma.billsGetPayload<{ include: ReturnType<typeof billList> }>) {
  const collectedPaisa = bill.billing_tenders.reduce((sum, tender) => sum + (tender.status === "confirmed" ? tender.amount_paisa : 0), 0);
  const pendingPaisa = bill.billing_tenders.reduce((sum, tender) => sum + (tender.status === "pending" ? tender.amount_paisa : 0), 0);
  return {
    slug: bill.slug, orderSlug: bill.order_slug, orderNumber: bill.orders.number, position: bill.position,
    tableSlug: bill.orders.table_slug, channel: bill.orders.channel, version: bill.version,
    subtotalPaisa: bill.subtotal_paisa, discountPaisa: bill.discount_paisa, chargePaisa: bill.charge_paisa,
    reason: bill.adjustment_reason, totalPaisa: bill.total_paisa, collectedPaisa, pendingPaisa,
    remainingPaisa: bill.total_paisa - collectedPaisa, availablePaisa: bill.total_paisa - collectedPaisa - pendingPaisa,
    receipt: bill.invoices,
  };
}

export function billData(bill: Prisma.billsGetPayload<{ include: ReturnType<typeof billDetail> }>) {
  return {
    ...billSummary(bill),
    items: bill.bill_items.map(({ quantity, line_slug, order_lines: line }) => ({
      lineSlug: line_slug, quantity, name: line.name, unitPaisa: line.unit_paisa,
      variant: line.variant, modifierNames: line.extra_names,
    })),
    tenders: bill.billing_tenders.map((entry) => ({
      slug: entry.slug, method: entry.method, status: entry.status, amountPaisa: entry.amount_paisa,
      changePaisa: entry.change_paisa, reference: entry.reference,
      ...(isGatewayProvider(entry.method) ? { paymentStatus: paymentState(entry), reviewReason: reviewReason(entry) } : {}),
    })),
  };
}

export async function getBill(db: DatabaseTransaction, outletSlug: string, billSlug: string) {
  const bill = await db.bills.findFirst({ where: { slug: billSlug, orders: { outlet_slug: outletSlug } }, include: billDetail(outletSlug) });
  if (!bill) throw new Problem(404, "BILL_NOT_FOUND", "Bill not found at this outlet.");
  return bill;
}

export async function makeBills(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, orderSlug: string, input: z.infer<typeof billInput>) {
  const order = await db.orders.findFirst({
    where: { slug: orderSlug, outlet_slug: outletSlug },
    select: {
      status: true, total_paisa: true,
      bills: { select: { slug: true }, take: 1 }, invoices: { select: { slug: true }, take: 1 },
      order_lines: { select: { slug: true, quantity: true, unit_paisa: true }, orderBy: { position: "asc" } },
    },
  });
  if (!order) throw new Problem(404, "ORDER_NOT_FOUND", "Order not found at this outlet.");
  if (!["accepted", "handed_over"].includes(order.status) || order.invoices.length || order.bills.length) {
    throw new Problem(409, "BILLING_ALREADY_STARTED", "Open this order’s existing bills or receipt.");
  }
  if (order.total_paisa !== input.expectedSubtotalPaisa) throw new Problem(409, "PRICE_CHANGED", "Review the current order total.");

  await ensureOutletCanCharge(db, outletSlug);
  const discount = input.discountPaisa ?? 0;
  const charge = input.chargePaisa ?? 0;
  if (discount || charge) {
    requirePermission(actor, "approval.decide");
    if (!input.reason) throw new Problem(400, "ADJUSTMENT_REASON", "Enter the reason for the adjustment.");
  }
  if (discount > order.total_paisa || order.total_paisa - discount + charge > maxPaisa) {
    throw new Problem(400, "BILL_LIMIT", "The adjustments exceed the supported bill total.");
  }

  const groups = input.groups ?? [order.order_lines.map(({ slug, quantity }) => ({ lineSlug: slug, quantity }))];
  const bySlug = new Map(order.order_lines.map((line) => [line.slug, line]));
  const remaining = new Map(order.order_lines.map((line) => [line.slug, line.quantity]));
  const subtotals = groups.map((group) => {
    const seen = new Set<string>();
    return group.reduce((sum, item) => {
      const line = bySlug.get(item.lineSlug);
      const quantity = remaining.get(item.lineSlug) ?? 0;
      if (!line || item.quantity > quantity || seen.has(item.lineSlug)) {
        throw new Problem(400, "INVALID_BILL_ALLOCATION", "Allocate each item quantity exactly once across the bills.");
      }
      seen.add(item.lineSlug);
      remaining.set(item.lineSlug, quantity - item.quantity);
      return checkedPaisa(BigInt(sum) + BigInt(item.quantity) * minorUnits(line.unit_paisa));
    }, 0);
  });
  if ([...remaining.values()].some(Boolean)) throw new Problem(400, "UNALLOCATED_ITEMS", "Assign all item quantities to bills.");
  if (subtotals.reduce((sum, part) => sum + BigInt(part), 0n) !== BigInt(order.total_paisa)) {
    throw new Problem(409, "FINANCIAL_SNAPSHOT_CONFLICT", "The saved line amounts do not reconcile with the order total.");
  }
  const discounts = allocatePaisa(discount, subtotals);
  const charges = allocatePaisa(charge, subtotals);
  const slugs = groups.map(() => newSlug("bill"));
  await db.resource_slugs.createMany({ data: slugs.map((slug) => ({ slug, kind: "bill" })) });
  await db.bills.createMany({
    data: slugs.map((slug, index) => ({
      slug, order_slug: orderSlug, created_by: actor.userSlug, position: index + 1, subtotal_paisa: subtotals[index]!,
      discount_paisa: discounts[index]!, charge_paisa: charges[index]!, adjustment_reason: input.reason,
      total_paisa: subtotals[index]! - discounts[index]! + charges[index]!,
    })),
  });
  await db.bill_items.createMany({
    data: groups.flatMap((group, index) => group.map((item) => ({ bill_slug: slugs[index]!, line_slug: item.lineSlug, quantity: item.quantity }))),
  });
  return { orderSlug, billSlugs: slugs };
}

export async function drawerForDelta(db: DatabaseTransaction, outletSlug: string, slug: string, date: Date, delta: number, expectedVersion?: number) {
  const drawer = await scopedDrawer(db, outletSlug, slug);
  if (drawer.status !== "open" || drawer.business_date.getTime() !== date.getTime() ||
    (expectedVersion !== undefined && drawer.version !== expectedVersion)) {
    throw new Problem(409, "DRAWER_CHANGED", "Refresh and select an open drawer for today.");
  }
  const next = await cashExpected(db, drawer) + delta;
  if (next < 0 || next > maxPaisa) throw new Problem(409, "DRAWER_LIMIT", "The cash movement would exceed the drawer balance limits.");
  await db.drawers.update({ where: { slug }, data: { version: { increment: 1 } } });
  return drawer;
}

export async function issueReceipt(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, billSlug: string, expectedVersion: number) {
  const bill = await getBill(db, outletSlug, billSlug);
  if (bill.invoices) return readReceipt(db, outletSlug, bill.invoices.slug);
  const totals = billData(bill);
  if (bill.version !== expectedVersion || totals.remainingPaisa !== 0 || totals.pendingPaisa !== 0) {
    throw new Problem(409, "BILL_NOT_SETTLED", "Refresh the bill and confirm its full balance before issuing a receipt.");
  }
  const outlet = await readOutlet(db, outletSlug, actor.businessSlug);
  const now = businessDate(outlet.time_zone);
  const change = totals.tenders.reduce((sum, tender) => sum + tender.changePaisa, 0);
  if (totals.totalPaisa + change > maxPaisa) throw new Problem(409, "BILL_LIMIT", "Total tendered exceeds the supported limit.");
  const invoiceSlug = newSlug("invoice");
  const number = `C-${outletSlug}-${isoDate(bill.orders.business_date).replaceAll("-", "")}-${bill.orders.number}-B${bill.position}`;
  await db.resource_slugs.create({ data: { slug: invoiceSlug, kind: "invoice" } });
  await db.invoices.create({
    data: {
      slug: invoiceSlug, order_slug: bill.order_slug, bill_slug: billSlug, outlet_date: now, issued_by: actor.userSlug,
      number, total_paisa: totals.totalPaisa, tendered_paisa: totals.totalPaisa + change,
    }
  });
  await db.bills.update({ where: { slug: billSlug }, data: { version: { increment: 1 } } });
  return readReceipt(db, outletSlug, invoiceSlug);
}
