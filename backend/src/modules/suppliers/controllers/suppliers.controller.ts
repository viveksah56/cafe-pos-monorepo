import { respond } from "@/shared/http/api-response";
import { listSuppliers } from "@/modules/suppliers/repositories/suppliers.repository";
import { createSupplier } from "@/modules/suppliers/services/suppliers.service";
import type { Request, Response } from "express";
import { parseInput } from "@/shared/validation/input";
import { supplierInputSchema } from "@/modules/suppliers/schema/suppliers.schemas";
import { outletRead, outletWrite } from "@/modules/outlets/services/outlet-policy";

class SuppliersController {
  async listSuppliers(req: Request, res: Response) {
    const { outletSlug } = await outletRead(req, "purchase.view");
    const data = await listSuppliers(outletSlug);
    respond.success(res, { data });
  }

  async createSupplier(req: Request, res: Response) {
    const input = parseInput(supplierInputSchema, req.body);
    const data = await outletWrite(req, "purchase.supplier.manage", "supplier.create", input, (db, _actor, outletSlug) =>
      createSupplier(db, outletSlug, input),
    );
    respond.created(res, { data });
  }
}

export default new SuppliersController();
