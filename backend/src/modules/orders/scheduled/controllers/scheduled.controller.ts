import { respond } from "@/shared/http/api-response";
import { listScheduledOrders } from "@/modules/orders/scheduled/repositories/scheduled.repository";
import { scheduleOrder, advanceScheduledOrder } from "@/modules/orders/scheduled/services/scheduled.service";
import type { Request, Response } from "express";
import { parseInput } from "@/shared/validation/input";
import { scheduleActionSchema, scheduleInputSchema } from "@/modules/orders/scheduled/schema/scheduled.schema";
import { outletParam, outletRead, outletWrite } from "@/modules/outlets/services/outlet-policy";

class ScheduledController {
  async list(req: Request, res: Response) {
    const { outletSlug } = await outletRead(req, "order.view");
    const recent = req.query.history === "true";
    const rows = await listScheduledOrders(outletSlug, recent);
    respond.success(res, {
      data: rows.map((row) => ({
        slug: row.slug,
        orderSlug: row.order_slug,
        orderNumber: row.orders?.number ?? null,
        channel: row.channel,
        status: row.status,
        scheduledAt: row.scheduled_at.toISOString(),
        version: row.version,
        customerName: row.customer_name,
        contact: row.contact,
        address: row.address,
        expectedTotalPaisa: row.expected_total_paisa,
        itemCount: Array.isArray(row.items) ? row.items.length : 0,
        readyForCompletion: row.orders?.status === "handed_over"
          && (row.orders.bills.length ? row.orders.bills.every((bill) => bill.invoices) : row.orders.invoices.length > 0),
      })),
    });
  }

  async create(req: Request, res: Response) {
    const input = parseInput(scheduleInputSchema, req.body, "Invalid scheduled order or delivery address.");
    const result = await outletWrite(req, "order.create", "fulfillment.schedule", input, (db, actor, outletSlug) =>
      scheduleOrder(db, actor, outletSlug, input),
    );
    respond.created(res, { data: result });
  }

  async advance(req: Request, res: Response) {
    const slug = outletParam(req, "scheduledSlug");
    const input = parseInput(scheduleActionSchema, req.body);
    const permission = { dispatch: "order.send", cancel: "order.void", complete: "order.fulfill" } as const;
    const result = await outletWrite(req, permission[input.action], "fulfillment.advance", { slug, input }, (db, actor, outletSlug) =>
      advanceScheduledOrder(db, actor, outletSlug, slug, input),
    );
    respond.success(res, { data: result });
  }
}

const scheduledController = new ScheduledController();
export default scheduledController;
