import { respond } from "@/shared/http/api-response";
import { captureFloorCash } from "@/modules/payments/tenders/services/floor-cash.service";
import type { Request, Response } from "express";
import { Problem } from "@/error/index";
import { parseInput } from "@/shared/validation/input";
import { isPrismaError } from "@/error/prisma.error";
import { cashTenderSchema } from "@/modules/cash-register/schema/cash.schema";
import { outletParam, outletWrite } from "@/modules/outlets/services/outlet-policy";

class FloorCashController {
  async payFloorOrder(req: Request, res: Response) {
    const orderSlug = outletParam(req, "orderSlug");
    const input = parseInput(cashTenderSchema, req.body);
    try {
      const data = await outletWrite(req, ["payment.capture_cash", "invoice.issue"], "floor.order.pay", { orderSlug, input }, (db, actor, outletSlug) =>
        captureFloorCash(db, actor, outletSlug, orderSlug, input),
      );
      respond.created(res, { data });
    } catch (error) {
      if (isPrismaError(error, "P2002")) throw new Problem(409, "ORDER_PAYMENT_STATE", "This order round already has a receipt.");
      throw error;
    }
  }
}

export default new FloorCashController();
