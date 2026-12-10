import { ordersResponseCodes } from "@/modules/orders/services/orders.constants";
import { respond } from "@/shared/http/api-response";
import type { Request, Response } from "express";
import { parseInput } from "@/shared/validation/input";
import { requirePermission } from "@/modules/access-control/services/auth-policy";
import { checkout } from "@/modules/orders/services/sales.service";
import { saleInput } from "@/modules/orders/schema/sales.schemas";
import { resolveHeldOrder } from "@/modules/orders/holds/services/holds.service";
import { outletWrite as write } from "@/modules/outlets/services/outlet-policy";

class CounterSalesController {
  async createSale(req: Request, res: Response) {
    const input = parseInput(saleInput, req.body, "Invalid cash sale");
    const data = await write(req, ["payment.capture_cash", "order.create", "order.send", "invoice.issue"], "counter.sale", input, async (tx, actor, outlet) => {
      if (input.heldOrderSlug) {
        requirePermission(actor, "order.edit");
        await resolveHeldOrder(tx, { slug: input.heldOrderSlug, outletSlug: outlet, ownerSlug: actor.userSlug });
      }
      return checkout(tx, actor, outlet, input);
    });
    respond.created(res, { code: ordersResponseCodes.ORDER_CREATED, message: "Order created", data: { ...data, refunded: data.refunded ?? false } });
  }
}

export default new CounterSalesController();
