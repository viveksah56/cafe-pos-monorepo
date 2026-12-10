import { Problem } from "@/error/index";
import { type DatabaseTransaction } from "@/infrastructure/database/transactions";
import { businessDate } from "@/shared/date/business-date";
import { readOutlet } from "@/modules/outlets/repositories/outlet-context.repository";
import { cashReversalSchema } from "@/modules/cash-register/schema/cash.schema";
import { moveCash } from "@/modules/cash-register/services/drawer-movements.service";
import type { StaffSession } from "@/modules/auth/services/session.service";
import type { z } from "zod";

export async function refundCashReceipt(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, receiptSlug: string, input: z.infer<typeof cashReversalSchema>) {
  const outlet = await readOutlet(db, outletSlug, actor.businessSlug);
  const invoice = await db.invoices.findFirst({
    where: { slug: receiptSlug, orders: { outlet_slug: outletSlug } },
    select: { total_paisa: true, bill_slug: true, drawer_movements: true, billing_refunds: { where: { outlet_slug: outletSlug }, take: 1 } },
  });
  if (!invoice) throw new Problem(404, "RECEIPT_NOT_FOUND", "Receipt not found");
  if (invoice.bill_slug || invoice.billing_refunds.length) {
    throw new Problem(409, "USE_BILLING_REFUND", "Open this receipt in Billing to refund its remaining balance.");
  }
  if (invoice.drawer_movements || invoice.total_paisa === 0) {
    throw new Problem(409, "REFUND_UNAVAILABLE", "There is no refundable balance on this receipt.");
  }
  return moveCash(
    db,
    outletSlug,
    input.drawerSlug,
    actor.userSlug,
    input.expectedVersion,
    businessDate(outlet.time_zone),
    -invoice.total_paisa,
    input.reason,
    receiptSlug,
  );
}
