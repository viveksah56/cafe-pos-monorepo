import { newSlug } from "@/shared/resources/slug";
import { Problem } from "@/error/index";
import { requireOutlet, requirePermission } from "@/modules/access-control/services/auth-policy";
import { transferBusinessScope } from "@/modules/inventory/transfers/repositories/transfers.repository";
import { changeStock } from "@/modules/inventory/services/stock.service";
import { transferDecisionSchema, transferInputSchema } from "@/modules/inventory/transfers/schema/transfers.schemas";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import type { StaffSession } from "@/modules/auth/services/session.service";
import type { z } from "zod";

export const transferSteps = {
  dispatch: { permission: "stock.transfer.dispatch", from: "draft", to: "in_transit" },
  receive: { permission: "stock.transfer.receive", from: "in_transit", to: "received" },
  cancel: { permission: "stock.transfer.create", from: "draft", to: "cancelled" },
} as const;

export async function createTransfer(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, input: z.infer<typeof transferInputSchema>) {
  requirePermission(actor, "stock.view");
  const rows = await db.stock_items.findMany({
    where: { slug: { in: [input.sourceSlug, input.destinationSlug] }, resource_slugs: { archived_at: null }, outlets: { business_slug: actor.businessSlug } },
  });
  const source = rows.find((item) => item.slug === input.sourceSlug && item.outlet_slug === outletSlug);
  const destination = rows.find((item) => item.slug === input.destinationSlug && item.outlet_slug !== outletSlug);
  if (!source || !destination) throw new Problem(404, "TRANSFER_STOCK", "Choose a source and a destination in separate outlets.");
  requireOutlet(actor, destination.outlet_slug);
  if (source.unit !== destination.unit || source.name.trim().toLowerCase() !== destination.name.trim().toLowerCase()) {
    throw new Problem(400, "TRANSFER_ITEM_MISMATCH", "Choose the same ingredient and unit at both outlets.");
  }
  const slug = newSlug("transfer");
  await db.resource_slugs.create({ data: { slug, kind: "transfer" } });
  return db.stock_transfers.create({
    data: { slug, source_slug: source.slug, destination_slug: destination.slug, created_by: actor.userSlug, quantity: input.quantity },
    select: { slug: true },
  });
}

export async function advanceTransfer(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, slug: string, input: z.infer<typeof transferDecisionSchema>) {
  const step = transferSteps[input.action];
  const scope = input.action === "receive" ? { destination: { outlet_slug: outletSlug } } : { source: { outlet_slug: outletSlug } };
  const transfer = await db.stock_transfers.findFirst({ where: { slug, AND: [scope, transferBusinessScope(actor.businessSlug)] }, include: { source: true, destination: true } });
  if (!transfer) throw new Problem(404, "TRANSFER_NOT_FOUND", "Transfer not found in this outlet.");
  if (transfer.status !== step.from || transfer.version !== input.expectedVersion) throw new Problem(409, "TRANSFER_CHANGED", "Refresh the transfer.");
  if (input.action === "dispatch") await changeStock(db, transfer.source, actor.userSlug, -transfer.quantity, "Transfer dispatch " + slug);
  if (input.action === "receive") await changeStock(db, transfer.destination, actor.userSlug, transfer.quantity, "Transfer receipt " + slug);
  return db.stock_transfers.update({ where: { slug }, data: { status: step.to, version: { increment: 1 } }, select: { slug: true, status: true, version: true } });
}
