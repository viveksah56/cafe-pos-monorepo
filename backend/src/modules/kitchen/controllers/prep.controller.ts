import { respond } from "@/shared/http/api-response";
import type { Request, Response } from "express";
import { prisma } from "@/infrastructure/database/client";
import { parseInput } from "@/shared/validation/input";
import type { Permission } from "@/modules/access-control/services/roles";
import { advanceTicket, stationTickets, stationWhere } from "@/modules/kitchen/services/prep.service";
import { ticketInput } from "@/modules/kitchen/schema/prep.schemas";
import { outletParam as slug, outletRead as read, outletWrite as write } from "@/modules/outlets/services/outlet-policy";

class PrepController {
  async listStations(req: Request, res: Response) {
    const { actor, outletSlug } = await read(req, "station.view");
    const stations = await prisma.stations.findMany({
      where: stationWhere(actor, outletSlug),
      select: { slug: true, name: true, kind: true },
      orderBy: [{ name: "asc" }, { slug: "asc" }],
    });
    respond.success(res, { data: stations });
  }

  async listStationTickets(req: Request, res: Response) {
    const { actor, outletSlug } = await read(req, "ticket.view");
    respond.success(res, { data: await stationTickets(prisma, actor, outletSlug, slug(req, "stationSlug")) });
  }

  async advanceTicket(req: Request, res: Response) {
    const ticketSlug = slug(req, "ticketSlug");
    const input = parseInput(ticketInput, req.body, "Invalid ticket action");
    const permissions = input.action === "handoff" ? (["ticket.advance", "order.fulfill"] as [Permission, Permission]) : "ticket.advance";
    const data = await write(req, permissions, "counter.ticket.advance", { ticketSlug, input }, (tx, actor, outlet) =>
      advanceTicket(tx, actor, outlet, ticketSlug, input),
    );
    respond.success(res, { data });
  }
}

export default new PrepController();
