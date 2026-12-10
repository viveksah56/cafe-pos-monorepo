import { Problem } from "@/error/index";
import { requirePermission } from "@/modules/access-control/services/auth-policy";
import { newOrderInput } from "@/modules/billing/bills/schema/billing.schemas";
import { makeBills } from "@/modules/billing/bills/services/bills.service";
import { businessDate } from "@/shared/date/business-date";
import { readOutlet } from "@/modules/outlets/repositories/outlet-context.repository";
import { createOrder } from "@/modules/orders/services/sales.service";
import { resolveHeldOrder } from "@/modules/orders/holds/services/holds.service";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import type { StaffSession } from "@/modules/auth/services/session.service";
import type { z } from "zod";

export async function openCounterBilling(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, input: z.infer<typeof newOrderInput>) {
  const outlet = await readOutlet(db, outletSlug, actor.businessSlug);
  if (input.heldOrderSlug) {
    requirePermission(actor, "order.edit");
    await resolveHeldOrder(db, { slug: input.heldOrderSlug, outletSlug, ownerSlug: actor.userSlug });
  }
  const order = await createOrder(db, actor, outletSlug, businessDate(outlet.time_zone), input.items, input.expectedSubtotalPaisa, input.channel);
  const lines = await db.order_lines.findMany({ where: { order_slug: order.slug }, orderBy: { position: "asc" }, select: { slug: true } });
  const groups = input.groups?.map((group) => group.map(({ itemIndex, quantity }) => {
    const line = lines[itemIndex];
    if (!line) throw new Problem(400, "INVALID_BILL_ALLOCATION", "Select an item that belongs to this cart.");
    return { lineSlug: line.slug, quantity };
  }));
  return makeBills(db, actor, outletSlug, order.slug, { ...input, groups });
}
