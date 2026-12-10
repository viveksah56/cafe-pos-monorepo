import { respond } from "@/shared/http/api-response";
import { listStockTransfers } from "@/modules/inventory/transfers/repositories/transfers.repository";
import { createTransfer, advanceTransfer, transferSteps } from "@/modules/inventory/transfers/services/transfers.service";
import type { Request, Response } from "express";
import { parseInput } from "@/shared/validation/input";
import { transferDecisionSchema, transferInputSchema } from "@/modules/inventory/transfers/schema/transfers.schemas";
import { outletParam, outletRead, outletWrite } from "@/modules/outlets/services/outlet-policy";

class TransfersController {
  async listTransfers(req: Request, res: Response) {
    const { actor, outletSlug } = await outletRead(req, "stock.view");
    const rows = await listStockTransfers(actor.businessSlug, outletSlug);
    respond.success(res, {
      data: rows.map((row) => ({
        slug: row.slug,
        status: row.status,
        version: row.version,
        quantity: row.quantity,
        createdAt: row.created_at.toISOString(),
        direction: row.source.outlet_slug === outletSlug ? "outgoing" : "incoming",
        source: { item: row.source.name, outlet: row.source.outlets.name, unit: row.source.unit },
        destination: { item: row.destination.name, outlet: row.destination.outlets.name, unit: row.destination.unit },
      })),
    });
  }

  async createTransfer(req: Request, res: Response) {
    const input = parseInput(transferInputSchema, req.body);
    const data = await outletWrite(req, "stock.transfer.create", "transfer.create", input, (db, actor, outletSlug) =>
      createTransfer(db, actor, outletSlug, input),
    );
    respond.created(res, { data });
  }

  async advanceTransfer(req: Request, res: Response) {
    const slug = outletParam(req, "transferSlug");
    const input = parseInput(transferDecisionSchema, req.body);
    const data = await outletWrite(req, transferSteps[input.action].permission, "transfer.advance", { slug, input }, (db, actor, outletSlug) =>
      advanceTransfer(db, actor, outletSlug, slug, input),
    );
    respond.success(res, { data });
  }
}

export default new TransfersController();
