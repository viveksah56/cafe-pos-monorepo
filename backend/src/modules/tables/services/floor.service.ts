import { Problem } from "@/error/index";
import { newSlug } from "@/shared/resources/slug";
import { type DatabaseTransaction } from "@/infrastructure/database/transactions";
import { requirePermission } from "@/modules/access-control/services/auth-policy";
import { businessDate } from "@/shared/date/business-date";
import { readOutlet } from "@/modules/outlets/repositories/outlet-context.repository";
import { createOrder } from "@/modules/orders/services/sales.service";
import {
  closeTableSchema, moveTableSchema, seatInputSchema,
  tableInputSchema, tableOrderInputSchema, voidOrderInputSchema
} from "@/modules/tables/schema/floor.schema";
import { restoreUnusedIngredients } from "@/modules/inventory/services/stock.service";
import type { StaffSession } from "@/modules/auth/services/session.service";
import type { z } from "zod";

import { needsPayment, findTable } from "@/modules/tables/repositories/floor.repository";

export async function readTable(db: DatabaseTransaction, outletSlug: string, slug: string) {
  const table = await findTable(db, outletSlug, slug);
  if (!table) throw new Problem(404, "TABLE_NOT_FOUND", "Table not found");
  return table;
}

function checkTable(tableVersion: number, expected: number) {
  if (tableVersion !== expected) throw new Problem(409, "TABLE_CHANGED", "The table changed. Refresh the floor and try again.");
}

export async function createTable(db: DatabaseTransaction, outletSlug: string, input: z.infer<typeof tableInputSchema>) {
  const slug = newSlug("table");
  await db.resource_slugs.create({ data: { slug, kind: "table" } });
  return db.dining_tables.create({ data: { slug, outlet_slug: outletSlug, ...input }, select: { slug: true, name: true, seats: true } });
}

export async function seatTable(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, tableSlug: string, input: z.infer<typeof seatInputSchema>) {
  const table = await readTable(db, outletSlug, tableSlug);
  checkTable(table.version, input.expectedVersion);
  if (table.party_size || input.partySize > table.seats) throw new Problem(409, "TABLE_UNAVAILABLE", "The table is occupied or has too few seats.");
  if (input.reservationSlug) {
    requirePermission(actor, "reservations.read");
    const updated = await db.reservations.updateMany({
      where: { slug: input.reservationSlug, table_slug: tableSlug, status: "booked", ends_at: { gt: new Date() } },
      data: { status: "seated" },
    });
    if (!updated.count) throw new Problem(409, "RESERVATION_UNAVAILABLE", "This table reservation is unavailable.");
  }
  return db.dining_tables.update({ where: { slug: tableSlug }, data: { party_size: input.partySize, version: { increment: 1 } }, select: { slug: true } });
}

export async function releaseTable(db: DatabaseTransaction, outletSlug: string, tableSlug: string, input: z.infer<typeof closeTableSchema>) {
  const table = await readTable(db, outletSlug, tableSlug);
  checkTable(table.version, input.expectedVersion);
  const unpaid = await db.orders.count({ where: { table_slug: tableSlug, status: { in: ["accepted", "handed_over"] }, ...needsPayment } });
  if (!table.party_size || unpaid) throw new Problem(409, "TABLE_OPEN_ORDERS", "Settle all rounds before releasing this table.");
  if (table.menu_token_hash) {
    await db.guest_orders.updateMany({
      where: { table_slug: tableSlug, visit_token_hash: table.menu_token_hash, status: "submitted" },
      data: { status: "rejected", resolved_at: new Date() },
    });
  }
  return db.dining_tables.update({ where: { slug: tableSlug }, data: { party_size: 0, menu_token_hash: null, version: { increment: 1 } }, select: { slug: true } });
}

export async function moveTable(db: DatabaseTransaction, outletSlug: string, tableSlug: string, input: z.infer<typeof moveTableSchema>) {
  const source = await readTable(db, outletSlug, tableSlug);
  const destination = await readTable(db, outletSlug, input.destinationSlug);
  checkTable(source.version, input.expectedVersion);
  checkTable(destination.version, input.destinationVersion);
  if (!source.party_size || destination.party_size || source.party_size > destination.seats) {
    throw new Problem(409, "TABLE_UNAVAILABLE", "Choose an empty table with enough seats.");
  }
  if (source.menu_token_hash) {
    await db.guest_orders.updateMany({
      where: { table_slug: source.slug, visit_token_hash: source.menu_token_hash, status: "submitted" },
      data: { status: "rejected", resolved_at: new Date() },
    });
  }
  await db.orders.updateMany({
    where: { table_slug: source.slug, outlet_slug: outletSlug, status: { in: ["accepted", "handed_over"] }, ...needsPayment },
    data: { table_slug: destination.slug },
  });
  await db.dining_tables.update({ where: { slug: source.slug }, data: { party_size: 0, menu_token_hash: null, version: { increment: 1 } } });
  return db.dining_tables.update({ where: { slug: destination.slug }, data: { party_size: source.party_size, menu_token_hash: null, version: { increment: 1 } }, select: { slug: true } });
}

export async function sendTableOrder(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, tableSlug: string, input: z.infer<typeof tableOrderInputSchema>) {
  const table = await readTable(db, outletSlug, tableSlug);
  checkTable(table.version, input.expectedTableVersion);
  if (!table.party_size) throw new Problem(409, "TABLE_NOT_SEATED", "Seat the party before sending a round.");
  const outlet = await readOutlet(db, outletSlug, actor.businessSlug);
  const order = await createOrder(db, actor, outletSlug, businessDate(outlet.time_zone), input.items, input.expectedTotalPaisa, "dine_in", tableSlug);
  await db.dining_tables.update({ where: { slug: tableSlug }, data: { version: { increment: 1 } } });
  return { slug: order.slug, number: order.number };
}

export async function voidTableOrder(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, orderSlug: string, input: z.infer<typeof voidOrderInputSchema>) {
  const order = await db.orders.findFirst({
    where: { slug: orderSlug, outlet_slug: outletSlug, channel: "dine_in" },
    include: { invoices: true, tickets: true, bills: { take: 1 } },
  });
  if (!order) throw new Problem(404, "ORDER_NOT_FOUND", "Order round not found");
  if (order.invoices.length || order.bills.length || order.status !== "accepted" || order.tickets.some((ticket) => ticket.state !== "queued")) {
    throw new Problem(409, "ORDER_VOID_STATE", "Only unpaid rounds that have not started preparation can be voided.");
  }
  await restoreUnusedIngredients(db, outletSlug, actor.userSlug, order.tickets.map((ticket) => ticket.slug));
  await db.tickets.updateMany({ where: { order_slug: orderSlug }, data: { state: "cancelled", version: { increment: 1 } } });
  await db.orders.update({ where: { slug: orderSlug }, data: { status: "rejected", cancellation_reason: input.reason } });
  return { slug: orderSlug, status: "rejected" };
}
