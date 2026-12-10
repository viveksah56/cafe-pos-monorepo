import { Problem } from "@/error/index";
import { newSlug } from "@/shared/resources/slug";
import { type DatabaseTransaction } from "@/infrastructure/database/transactions";
import { maxPaisa } from "@/shared/validation/pos.schemas";
import { cashExpected, scopedDrawer } from "@/modules/cash-register/services/drawer.service";

export async function moveCash(
  db: DatabaseTransaction,
  outletSlug: string,
  drawerSlug: string,
  actorSlug: string,
  expectedVersion: number,
  date: Date,
  amount: number,
  reason: string,
  invoiceSlug?: string,
) {
  const drawer = await scopedDrawer(db, outletSlug, drawerSlug);
  if (drawer.status !== "open" || drawer.version !== expectedVersion || drawer.business_date.getTime() !== date.getTime()) {
    throw new Problem(409, "DRAWER_CHANGED", "The drawer changed. Refresh the balance and try again.");
  }
  const balance = (await cashExpected(db, drawer)) + amount;
  if (balance < 0 || balance > maxPaisa) throw new Problem(409, "DRAWER_LIMIT", "The cash movement would exceed the drawer limits.");
  const slug = newSlug("cash-movement");
  await db.resource_slugs.create({ data: { slug, kind: "cash-movement" } });
  await db.drawer_movements.create({ data: { slug, drawer_slug: drawerSlug, actor_slug: actorSlug, invoice_slug: invoiceSlug, amount_paisa: amount, reason } });
  await db.drawers.update({ where: { slug: drawerSlug }, data: { version: { increment: 1 } } });
  return { slug, amountPaisa: amount, expectedPaisa: balance };
}
