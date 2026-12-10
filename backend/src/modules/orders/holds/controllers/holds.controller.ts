import { respond } from "@/shared/http/api-response";
import type { Request, Response } from "express";
import { prisma } from "@/infrastructure/database/client";
import { Problem } from "@/error/index";
import { newSlug } from "@/shared/resources/slug";
import { parseInput } from "@/shared/validation/input";
import { priceItems } from "@/modules/orders/services/sales.service";
import { holdInputSchema } from "@/modules/orders/holds/schema/holds.schema";
import { resolveHeldOrder } from "@/modules/orders/holds/services/holds.service";
import { outletParam, outletRead, outletWrite } from "@/modules/outlets/services/outlet-policy";

class HoldsController {
  async list(req: Request, res: Response) {
    const { actor, outletSlug } = await outletRead(req, "order.edit");
    const data = await prisma.held_orders.findMany({
      where: { outlet_slug: outletSlug, owner_slug: actor.userSlug, resolved_at: null },
      select: { slug: true, name: true, items: true, created_at: true },
      orderBy: [{ created_at: "desc" }, { slug: "desc" }],
      take: 50,
    });
    respond.success(res, { data: data.map(({ created_at, ...row }) => ({ ...row, createdAt: created_at.toISOString() })) });
  }

  async create(req: Request, res: Response) {
    const input = parseInput(holdInputSchema, req.body);
    const data = await outletWrite(req, "order.edit", "hold.save", input, async (db, actor, outletSlug) => {
      const count = await db.held_orders.count({ where: { outlet_slug: outletSlug, owner_slug: actor.userSlug, resolved_at: null } });
      if (count >= 50) throw new Problem(409, "HOLD_LIMIT", "Recall or discard an existing held order first.");
      const slug = newSlug("held-order");
      await priceItems(db, outletSlug, slug, input.items);
      await db.resource_slugs.create({ data: { slug, kind: "held-order" } });
      const row = await db.held_orders.create({ data: { slug, outlet_slug: outletSlug, owner_slug: actor.userSlug, ...input } });
      return { slug, name: row.name };
    });
    respond.created(res, { data });
  }

  async discard(req: Request, res: Response) {
    const slug = outletParam(req, "heldOrderSlug");
    const data = await outletWrite(req, "order.edit", "hold.discard", { slug }, async (db, actor, outletSlug) => {
      await resolveHeldOrder(db, { slug, outletSlug, ownerSlug: actor.userSlug });
      return { slug };
    });
    respond.success(res, { data });
  }
}

const holdsController = new HoldsController();
export default holdsController;
