import { respond } from "@/shared/http/api-response";
import { handoffOrder } from "@/modules/kitchen/expo/services/expo.service";
import type { Request, Response } from "express";
import { prisma } from "../../../../infrastructure/database/client.js";
import { parseInput } from "@/shared/validation/input";
import { requirePermission } from "@/modules/access-control/services/auth-policy";
import { stationWhere } from "@/modules/kitchen/services/prep.service";
import { expoHandoffSchema } from "@/modules/kitchen/expo/schema/expo.schema";
import { outletParam, outletRead, outletWrite } from "@/modules/outlets/services/outlet-policy";

class ExpoController {
  async list(req: Request, res: Response) {
    const { actor, outletSlug } = await outletRead(req, "ticket.view");
    requirePermission(actor, "order.fulfill");
    const allowed = await prisma.stations.findMany({ where: stationWhere(actor, outletSlug), select: { slug: true } });
    const scope = new Set(allowed.map(({ slug }) => slug));
    const orders = await prisma.orders.findMany({
      where: {
        outlet_slug: outletSlug,
        status: "accepted",
        tickets: { some: { station_slug: { in: [...scope] }, state: { in: ["queued", "preparing", "ready"] } } },
      },
      orderBy: [{ created_at: "asc" }, { slug: "asc" }],
      take: 100,
      select: {
        slug: true,
        number: true,
        channel: true,
        created_at: true,
        order_lines: {
          where: { station_slug: { in: [...scope] } }, orderBy: { position: "asc" },
          select: { slug: true, name: true, quantity: true }
        },
        dining_tables: { select: { name: true } },
        tickets: { select: { slug: true, state: true, version: true, station_slug: true, stations: { select: { name: true } } } },
      },
    });
    respond.success(res, {
      data: orders.map((order) => {
        const active = order.tickets.filter((ticket) => ticket.state !== "handed_over");
        return {
          slug: order.slug,
          number: order.number,
          channel: order.channel,
          tableName: order.dining_tables?.name ?? null,
          createdAt: order.created_at.toISOString(),
          items: order.order_lines,
          ready: active.every((ticket) => ticket.state === "ready" && scope.has(ticket.station_slug)),
          restricted: order.tickets.some((ticket) => !scope.has(ticket.station_slug)),
          tickets: order.tickets.filter((ticket) => scope.has(ticket.station_slug)).map((ticket) => ({
            slug: ticket.slug,
            state: ticket.state,
            version: ticket.version,
            station: ticket.stations.name,
          })),
        };
      }),
    });
  }

  async handoff(req: Request, res: Response) {
    const orderSlug = outletParam(req, "orderSlug");
    const input = parseInput(expoHandoffSchema, req.body);
    const data = await outletWrite(req, ["ticket.advance", "order.fulfill"], "expo.handoff", { orderSlug, input }, (db, actor, outletSlug) =>
      handoffOrder(db, actor, outletSlug, orderSlug, input),
    );
    respond.success(res, { data });
  }
}

const expoController = new ExpoController();
export default expoController;
