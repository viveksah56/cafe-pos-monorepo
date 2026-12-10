import { respond } from "@/shared/http/api-response";
import { listPurchaseOrders } from "@/modules/procurement/repositories/procurement.repository";
import { createPurchaseOrder, advancePurchaseOrder, purchaseSteps } from "@/modules/procurement/services/procurement.service";
import type { Request, Response } from "express";
import { parseInput } from "@/shared/validation/input";
import {
  purchaseDecisionSchema, purchaseInputSchema,
} from "@/modules/procurement/schema/procurement.schema";
import { outletParam, outletRead, outletWrite } from "@/modules/outlets/services/outlet-policy";

class ProcurementController {
  async listOrders(req: Request, res: Response) {
    const { outletSlug } = await outletRead(req, "purchase.view");
    const rows = await listPurchaseOrders(outletSlug);
    respond.success(res, {
      data: rows.map((row) => ({
        slug: row.slug,
        status: row.status,
        version: row.version,
        note: row.note,
        createdAt: row.created_at.toISOString(),
        supplier: row.suppliers.name,
        lines: row.purchase_lines.map((line) => ({
          stockSlug: line.stock_slug,
          quantity: line.quantity,
          receivedQuantity: line.received_quantity,
          costPaisa: line.cost_paisa,
          name: line.stock_items.name,
          unit: line.stock_items.unit,
        })),
      })),
    });
  }

  async createOrder(req: Request, res: Response) {
    const input = parseInput(purchaseInputSchema, req.body);
    const data = await outletWrite(req, "purchase.create", "purchase.create", input, (db, actor, outletSlug) =>
      createPurchaseOrder(db, actor, outletSlug, input),
    );
    respond.created(res, { data });
  }

  async advanceOrder(req: Request, res: Response) {
    const slug = outletParam(req, "purchaseSlug");
    const input = parseInput(purchaseDecisionSchema, req.body);
    const data = await outletWrite(req, purchaseSteps[input.action].permission, "purchase.advance", { slug, input }, (db, actor, outletSlug) =>
      advancePurchaseOrder(db, actor, outletSlug, slug, input),
    );
    respond.success(res, { data });
  }
}

const procurementController = new ProcurementController();
export default procurementController;
