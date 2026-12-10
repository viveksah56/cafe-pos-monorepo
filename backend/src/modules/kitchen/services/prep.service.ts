import type { z } from "zod";
import { Problem } from "@/error/index";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import type { StaffSession } from "@/modules/auth/services/session.service";
import type { Prisma } from "@/prisma/generated/client";
import type { ticketInput } from "@/modules/kitchen/schema/prep.schemas";

const allStationRoles = new Set(["role-owner", "role-outlet-admin", "role-shift-manager"]);

export function stationWhere(actor: StaffSession, outletSlug: string): Prisma.stationsWhereInput {
  return {
    outlet_slug: outletSlug, resource_slugs: { archived_at: null },
    ...(allStationRoles.has(actor.roleSlug) ? {} : { slug: { in: actor.stationSlugs } }),
  };
}

const ticketInclude = {
  orders: { include: { order_lines: { orderBy: { position: "asc" } } } },
} satisfies Prisma.ticketsInclude;

function ticketData(ticket: Prisma.ticketsGetPayload<{ include: typeof ticketInclude }>) {
  return {
    slug: ticket.slug, stationSlug: ticket.station_slug, orderNumber: ticket.orders.number,
    status: ticket.state, version: ticket.version, createdAt: ticket.created_at.toISOString(),
    items: ticket.orders.order_lines.filter((line) => line.station_slug === ticket.station_slug).map((line) => ({
      slug: line.slug, name: line.name, quantity: line.quantity, notes: line.notes,
      variant: line.variant, modifierNames: line.extra_names,
    })),
  };
}

export async function stationTickets(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, stationSlug: string) {
  const station = await db.stations.findFirst({ where: { AND: [stationWhere(actor, outletSlug), { slug: stationSlug }] } });
  if (!station) throw new Problem(404, "STATION_NOT_FOUND", "Preparation station not found");
  const rows = await db.tickets.findMany({
    where: {
      station_slug: stationSlug, orders: { outlet_slug: outletSlug },
      state: { in: ["queued", "preparing", "ready"] }, resource_slugs: { archived_at: null },
    },
    orderBy: [{ created_at: "asc" }, { slug: "asc" }],
    take: 200,
    include: ticketInclude,
  });
  return rows.map(ticketData);
}

const actions = {
  start: { from: "queued", to: "preparing" },
  mark_ready: { from: "preparing", to: "ready" },
  handoff: { from: "ready", to: "handed_over" },
} as const;

export async function advanceTicket(
  db: DatabaseTransaction, actor: StaffSession, outletSlug: string, slug: string, input: z.infer<typeof ticketInput>,
) {
  const ticket = await db.tickets.findFirst({
    where: {
      slug, stations: stationWhere(actor, outletSlug), orders: { outlet_slug: outletSlug },
      resource_slugs: { archived_at: null },
    },
    select: { slug: true, order_slug: true, state: true, version: true },
  });
  if (!ticket) throw new Problem(404, "TICKET_NOT_FOUND", "Preparation ticket not found");
  const action = actions[input.action];
  if (ticket.version !== input.expectedVersion || ticket.state !== action.from) {
    throw new Problem(409, "TICKET_CHANGED", "The ticket changed. Refresh the queue.");
  }
  const updated = await db.tickets.update({
    where: { slug }, data: { state: action.to, version: { increment: 1 } }, include: ticketInclude,
  });
  if (action.to === "handed_over" && await db.tickets.count({
    where: { order_slug: ticket.order_slug, state: { in: ["queued", "preparing", "ready"] } },
  }) === 0) {
    await db.orders.update({ where: { slug: ticket.order_slug }, data: { status: "handed_over" } });
  }
  return ticketData(updated);
}
