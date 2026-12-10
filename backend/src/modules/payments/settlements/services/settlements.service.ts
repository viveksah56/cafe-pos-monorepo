import { settlementOutletScope } from "./settlement-scope.js";
import { Problem } from "@/error/index";
import { newSlug } from "@/shared/resources/slug";
import { settlementInputSchema } from "@/modules/payments/settlements/schema/settlements.schema";
import { maxPaisa } from "@/shared/validation/pos.schemas";
import { businessDate } from "@/shared/date/business-date";
import { readOutlet } from "@/modules/outlets/repositories/outlet-context.repository";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import type { StaffSession } from "@/modules/auth/services/session.service";
import type { z } from "zod";

export async function reconcileSettlement(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, input: z.infer<typeof settlementInputSchema>) {
  const date = new Date(input.settlementDate);
  const today = businessDate((await readOutlet(db, outletSlug, actor.businessSlug)).time_zone);
  if (date > today) throw new Problem(400, "FUTURE_SETTLEMENT", "Use the date of a deposit already received.");

  const tenderSlugs = input.tenderSlugs;
  const refundSlugs = input.refundSlugs ?? [];
  const outlet = settlementOutletScope(outletSlug);
  const scope = { method: input.method, settlement_slug: null, business_date: { lte: date } };
  const tenders = await db.billing_tenders.findMany({ where: { ...scope, ...outlet.tender, status: "confirmed", slug: { in: tenderSlugs } }, select: { amount_paisa: true } });
  const refunds = await db.billing_refunds.findMany({ where: { ...scope, ...outlet.refund, slug: { in: refundSlugs } }, select: { amount_paisa: true } });

  if (tenders.length !== tenderSlugs.length || refunds.length !== refundSlugs.length) {
    throw new Problem(409, "SETTLEMENT_ITEMS_CHANGED", "Some transactions are mismatched, already reconciled, or dated after the deposit.");
  }
  const gross = tenders.reduce((total, item) => total + item.amount_paisa, 0);
  const refunded = refunds.reduce((total, item) => total + item.amount_paisa, 0);
  if (gross > maxPaisa || gross - refunded - input.feePaisa !== input.netPaisa) {
    throw new Problem(400, "SETTLEMENT_TOTAL_MISMATCH", "Gross payments minus refunds and fees must equal the actual deposit.");
  }

  const slug = newSlug("settlement");
  await db.resource_slugs.create({ data: { slug, kind: "settlement" } });
  await db.billing_settlements.create({
    data: {
      slug,
      actor_slug: actor.userSlug,
      outlet_slug: outletSlug,
      method: input.method,
      deposit_reference: input.depositReference,
      settlement_date: date,
      gross_paisa: gross,
      refund_paisa: refunded,
      fee_paisa: input.feePaisa,
      net_paisa: input.netPaisa,
    },
  });
  const claimedTenders = await db.billing_tenders.updateMany({ where: { ...scope, ...outlet.tender, status: "confirmed", slug: { in: tenderSlugs } }, data: { settlement_slug: slug } });
  const claimedRefunds = await db.billing_refunds.updateMany({ where: { ...scope, ...outlet.refund, slug: { in: refundSlugs } }, data: { settlement_slug: slug } });
  if (claimedTenders.count !== tenderSlugs.length || claimedRefunds.count !== refundSlugs.length) {
    throw new Problem(409, "SETTLEMENT_ITEMS_CHANGED", "Refresh the unmatched transactions.");
  }
  return { slug, grossPaisa: gross, refundPaisa: refunded, feePaisa: input.feePaisa, netPaisa: input.netPaisa };
}
