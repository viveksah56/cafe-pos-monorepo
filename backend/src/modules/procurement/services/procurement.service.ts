import { Problem } from "@/error/index";
import { newSlug } from "@/shared/resources/slug";
import { maxPaisa } from "@/shared/validation/pos.schemas";
import {
  purchaseDecisionSchema, purchaseInputSchema,
} from "@/modules/procurement/schema/procurement.schema";
import { changeStock } from "@/modules/inventory/services/stock.service";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import type { StaffSession } from "@/modules/auth/services/session.service";
import type { z } from "zod";

export const purchaseSteps = {
  approve: { permission: "purchase.approve", from: "draft", to: "approved" },
  receive: { permission: "purchase.receive", from: "approved", to: "received" },
  cancel: { permission: "purchase.approve", from: "draft", to: "cancelled" },
} as const;

export async function createPurchaseOrder(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, input: z.infer<typeof purchaseInputSchema>) {
  const supplier = await db.suppliers.findFirst({ where: { slug: input.supplierSlug, outlet_slug: outletSlug, resource_slugs: { archived_at: null } } });
  const slugs = input.lines.map(({ stockSlug }) => stockSlug);
  const count = await db.stock_items.count({
    where: { slug: { in: slugs }, outlet_slug: outletSlug, resource_slugs: { archived_at: null } },
  });
  if (!supplier || slugs.length !== count) throw new Problem(400, "INVALID_PURCHASE", "Choose a local supplier and each outlet ingredient once.");
  if (input.lines.reduce((total, line) => total + line.quantity * line.costPaisa, 0) > maxPaisa) {
    throw new Problem(400, "PURCHASE_LIMIT", "The purchase order exceeds the supported total.");
  }
  const slug = newSlug("purchase-order");
  await db.resource_slugs.create({ data: { slug, kind: "purchase-order" } });
  await db.purchase_orders.create({
    data: {
      slug,
      outlet_slug: outletSlug,
      created_by: actor.userSlug,
      supplier_slug: supplier.slug,
      note: input.note,
      purchase_lines: { create: input.lines.map((line) => ({ stock_slug: line.stockSlug, quantity: line.quantity, cost_paisa: line.costPaisa })) },
    },
  });
  return { slug };
}

export async function advancePurchaseOrder(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, slug: string, input: z.infer<typeof purchaseDecisionSchema>) {
  const step = purchaseSteps[input.action];
  const order = await db.purchase_orders.findFirst({
    where: { slug, outlet_slug: outletSlug },
    include: { purchase_lines: { include: { stock_items: true } } },
  });
  if (!order) throw new Problem(404, "PURCHASE_NOT_FOUND", "Purchase order not found.");
  if (order.status !== step.from || order.version !== input.expectedVersion) throw new Problem(409, "PURCHASE_CHANGED", "Refresh the purchase order.");

  let status: string = step.to;
  if (input.action === "receive") {
    const byStock = new Map(order.purchase_lines.map((line) => [line.stock_slug, line]));
    const received = input.lines ?? order.purchase_lines.flatMap((line) =>
      line.received_quantity < line.quantity ? [{ stockSlug: line.stock_slug, quantity: line.quantity - line.received_quantity }] : [],
    );
    if (new Set(received.map((line) => line.stockSlug)).size !== received.length) {
      throw new Problem(400, "DUPLICATE_PURCHASE_LINE", "Enter the received quantity once per ingredient.");
    }
    for (const entry of received) {
      const line = byStock.get(entry.stockSlug);
      if (!line || entry.quantity > line.quantity - line.received_quantity) {
        throw new Problem(409, "PURCHASE_RECEIVE_LIMIT", "The quantity exceeds the amount still due for this ingredient.");
      }
      await changeStock(db, line.stock_items, actor.userSlug, entry.quantity, "Purchase receipt " + slug);
      await db.purchase_lines.update({
        where: { purchase_slug_stock_slug: { purchase_slug: slug, stock_slug: line.stock_slug } },
        data: { received_quantity: { increment: entry.quantity } },
      });
      line.received_quantity += entry.quantity;
    }
    if (order.purchase_lines.some((line) => line.received_quantity < line.quantity)) status = "approved";
  }
  return db.purchase_orders.update({ where: { slug }, data: { status, version: { increment: 1 } }, select: { slug: true, status: true, version: true } });
}
