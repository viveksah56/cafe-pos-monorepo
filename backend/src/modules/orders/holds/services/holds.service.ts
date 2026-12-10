import { Problem } from "@/error/index";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";

export async function resolveHeldOrder(db: DatabaseTransaction, scope: { slug: string; outletSlug: string; ownerSlug: string }) {
  const { slug, outletSlug, ownerSlug } = scope;
  const affected = await db.held_orders.updateMany({
    where: { slug, outlet_slug: outletSlug, owner_slug: ownerSlug, resolved_at: null },
    data: { resolved_at: new Date() },
  });
  if (!affected.count) throw new Problem(409, "HELD_ORDER_RESOLVED", "This held order is unavailable or was already resolved.");
}
