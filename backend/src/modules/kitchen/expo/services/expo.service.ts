import { Problem } from "@/error/index";
import { stationWhere } from "@/modules/kitchen/services/prep.service";
import { expoHandoffSchema } from "@/modules/kitchen/expo/schema/expo.schema";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import type { StaffSession } from "@/modules/auth/services/session.service";
import type { z } from "zod";

export async function handoffOrder(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, orderSlug: string, input: z.infer<typeof expoHandoffSchema>) {
  const allowed = await db.stations.findMany({ where: stationWhere(actor, outletSlug), select: { slug: true } });
  const scope = new Set(allowed.map(({ slug }) => slug));
  const order = await db.orders.findFirst({
    where: { slug: orderSlug, outlet_slug: outletSlug, status: "accepted" },
    select: { tickets: { where: { state: { not: "handed_over" } }, select: { slug: true, version: true, state: true, station_slug: true } } },
  });
  if (!order?.tickets.length) throw new Problem(404, "ORDER_NOT_FOUND", "Active order not found.");
  const expected = new Map(input.tickets.map((ticket) => [ticket.slug, ticket.version]));
  if (order.tickets.some((ticket) => !scope.has(ticket.station_slug))) {
    throw new Problem(403, "STATION_ACCESS_REQUIRED", "This order needs a reviewer with access to every remaining station.");
  }
  if (expected.size !== order.tickets.length || order.tickets.some((ticket) => ticket.state !== "ready" || expected.get(ticket.slug) !== ticket.version)) {
    throw new Problem(409, "ORDER_NOT_READY", "Refresh the queue and wait for every station to finish.");
  }
  await db.tickets.updateMany({ where: { slug: { in: [...expected.keys()] } }, data: { state: "handed_over", version: { increment: 1 } } });
  await db.orders.update({ where: { slug: orderSlug }, data: { status: "handed_over" } });
  return { slug: orderSlug, status: "handed_over" };
}
