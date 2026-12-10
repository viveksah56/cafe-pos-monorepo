import { requireApprovedSaleTaxPolicy } from "@/modules/billing/taxes/services/tax-policy";
import { requireSaleCurrency } from "@/shared/money/currency";
import { Problem } from "@/error/index";
import { type DatabaseTransaction } from "@/infrastructure/database/transactions";
import { businessDate } from "@/shared/date/business-date";
import { readOutlet } from "@/modules/outlets/repositories/outlet-context.repository";
import { receiveCash } from "@/modules/orders/services/sales.service";
import { cashTenderSchema } from "@/modules/cash-register/schema/cash.schema";
import type { StaffSession } from "@/modules/auth/services/session.service";
import type { z } from "zod";

export async function captureFloorCash(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, orderSlug: string, input: z.infer<typeof cashTenderSchema>) {
  const outlet = await readOutlet(db, outletSlug, actor.businessSlug);
  const order = await db.orders.findFirst({
    where: { slug: orderSlug, outlet_slug: outletSlug, channel: "dine_in" },
    include: { invoices: { take: 1 }, bills: { take: 1 } },
  });
  if (!order) throw new Problem(404, "ORDER_NOT_FOUND", "Order round not found");
  if (order.invoices.length || order.bills.length || !["accepted", "handed_over"].includes(order.status)) {
    throw new Problem(409, "ORDER_PAYMENT_STATE", "This order round cannot take another payment.");
  }
  requireSaleCurrency(outlet.currency);
  requireApprovedSaleTaxPolicy(outlet.tax_enabled);
  return receiveCash(db, actor, order, input.drawerSlug, input.tenderedPaisa, businessDate(outlet.time_zone));
}
