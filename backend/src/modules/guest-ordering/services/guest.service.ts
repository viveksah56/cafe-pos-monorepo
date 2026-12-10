import { Problem } from "@/error/index";
import { type DatabaseTransaction } from "@/infrastructure/database/transactions";
import { parseInput } from "@/shared/validation/input";
import { issuedToken, tokenDigest } from "@/shared/security/tokens";
import { newSlug } from "@/shared/resources/slug";
import { saleItems } from "@/modules/orders/schema/sales.schemas";
import { businessDate } from "@/shared/date/business-date";
import { readOutlet } from "@/modules/outlets/repositories/outlet-context.repository";
import { createOrder } from "@/modules/orders/services/sales.service";
import {
  guestDecisionInputSchema, guestLinkInputSchema
} from "@/modules/guest-ordering/schema/guest.schema";
import type { StaffSession } from "@/modules/auth/services/session.service";
import type { z } from "zod";

export async function issueMenuVisit(db: DatabaseTransaction, outletSlug: string, tableSlug: string, input: z.infer<typeof guestLinkInputSchema>) {
  const table = await db.dining_tables.findFirst({ where: { slug: tableSlug, outlet_slug: outletSlug, resource_slugs: { archived_at: null } } });
  if (!table) throw new Problem(404, "TABLE_NOT_FOUND", "Table not found.");
  if (input.expectedVersion !== table.version || !table.party_size) throw new Problem(409, "TABLE_CHANGED", "Refresh the floor and select a seated table.");
  if (table.menu_token_hash && await db.guest_orders.count({
    where: { table_slug: tableSlug, visit_token_hash: table.menu_token_hash, status: "submitted" },
  })) throw new Problem(409, "GUEST_ORDERS_PENDING", "Review the current guest requests before rotating this link.");
  const reference = newSlug("guest-visit");
  const token = issuedToken("guest-visit", reference);
  await db.dining_tables.update({ where: { slug: tableSlug }, data: { menu_token_hash: tokenDigest(token), version: { increment: 1 } } });
  return { reference };
}

export async function resolveGuestOrder(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, slug: string, input: z.infer<typeof guestDecisionInputSchema>) {
  const guest = await db.guest_orders.findFirst({ where: { slug, dining_tables: { outlet_slug: outletSlug } }, include: { dining_tables: true } });
  if (!guest) throw new Problem(404, "GUEST_ORDER_NOT_FOUND", "Guest request not found.");
  const table = guest.dining_tables;
  if (guest.status !== "submitted" || !table.party_size || table.menu_token_hash !== guest.visit_token_hash) {
    throw new Problem(409, "GUEST_ORDER_CHANGED", "The guest request was already resolved or its visit ended.");
  }
  let orderSlug: string | undefined;
  if (input.action === "accept") {
    const outlet = await readOutlet(db, outletSlug, actor.businessSlug);
    const items = parseInput(saleItems, guest.items, "Invalid stored guest order");
    const order = await createOrder(db, actor, outletSlug, businessDate(outlet.time_zone), items, guest.total_paisa, "dine_in", table.slug);
    orderSlug = order.slug;
    await db.dining_tables.update({ where: { slug: table.slug }, data: { version: { increment: 1 } } });
  }
  const status = input.action === "accept" ? "accepted" : "rejected";
  await db.guest_orders.update({ where: { slug }, data: { status, order_slug: orderSlug, resolved_at: new Date() } });
  return { slug, status };
}
