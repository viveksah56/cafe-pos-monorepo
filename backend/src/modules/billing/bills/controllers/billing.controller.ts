import { respond } from "@/shared/http/api-response";
import { readBillableOrder } from "@/modules/billing/bills/repositories/billing.repository";
import { openCounterBilling } from "@/modules/billing/bills/services/counter-billing.service";
import { pageQuery, pageResult } from "@/shared/http/pagination";
import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../../../infrastructure/database/client.js";
import { Problem } from "@/error/index";
import { parseInput, slugSchema } from "@/shared/validation/input";
import { isPrismaError } from "@/error/prisma.error";
import {
  billInput, issueInput, newOrderInput,
} from "@/modules/billing/bills/schema/billing.schemas";
import { billData, billDetail, billList, billSummary, getBill, issueReceipt, makeBills } from "@/modules/billing/bills/services/bills.service";
import { outletParam, outletRead, outletWrite } from "@/modules/outlets/services/outlet-policy";
import type { Prisma } from "@/prisma/generated/client";

const billsQuerySchema = z.object({
  orderSlug: slugSchema.optional(),
  includeIssued: z.literal("true").optional(),
  compact: z.literal("true").optional(),
  cursor: z.string().optional(),
  limit: z.string().optional(),
});

class BillingController {
  async listBills(req: Request, res: Response) {
    const { actor, outletSlug } = await outletRead(req, "bill.view");
    const query = parseInput(billsQuerySchema, req.query);
    const scope = [actor.userSlug, outletSlug, query.orderSlug ?? "", query.includeIssued ?? ""].join(":") +
      (query.compact ? ":compact" : "");
    const { after, limit } = pageQuery(query, scope);
    const args = {
      where: {
        orders: { outlet_slug: outletSlug },
        ...(query.orderSlug ? { order_slug: query.orderSlug } : {}),
        ...(!query.orderSlug && !query.includeIssued ? { invoices: null } : {}),
      },
      orderBy: query.orderSlug ? [{ position: "asc" }, { slug: "asc" }] : [{ created_at: "desc" }, { slug: "desc" }],
      ...(after ? { cursor: { slug: after }, skip: 1 } : {}),
      take: limit + 1,
    } satisfies Prisma.billsFindManyArgs;
    const rows = query.compact
      ? (await prisma.bills.findMany({ ...args, include: billList(outletSlug) })).map(billSummary)
      : (await prisma.bills.findMany({ ...args, include: billDetail(outletSlug) })).map(billData);
    respond.success(res, pageResult(rows, limit, scope));
  }

  async getBill(req: Request, res: Response) {
    const { outletSlug } = await outletRead(req, "bill.view");
    respond.success(res, { data: billData(await getBill(prisma, outletSlug, outletParam(req, "billSlug"))) });
  }

  async getOrder(req: Request, res: Response) {
    const { outletSlug } = await outletRead(req, "bill.view");
    const order = await readBillableOrder(outletSlug, outletParam(req, "orderSlug"));
    if (!order) throw new Problem(404, "ORDER_NOT_FOUND", "Order not found at this outlet.");
    respond.success(res, {
      data: {
        slug: order.slug,
        number: order.number,
        status: order.status,
        subtotalPaisa: order.total_paisa,
        billSlugs: order.bills.map((bill) => bill.slug),
        legacyReceiptSlug: order.invoices[0]?.slug ?? null,
        items: order.order_lines.map((line) => ({
          slug: line.slug,
          name: line.name,
          unitPaisa: line.unit_paisa,
          quantity: line.quantity,
          variant: line.variant,
          modifierNames: line.extra_names,
        })),
      },
    });
  }

  async createBills(req: Request, res: Response) {
    const orderSlug = outletParam(req, "orderSlug");
    const input = parseInput(billInput, req.body);
    try {
      const data = await outletWrite(req, "bill.create", "billing.split", { orderSlug, input }, (db, actor, outletSlug) =>
        makeBills(db, actor, outletSlug, orderSlug, input),
      );
      respond.created(res, { data });
    } catch (error) {
      if (isPrismaError(error, "P2002")) throw new Problem(409, "BILLING_ALREADY_STARTED", "Open this order’s existing bills.");
      throw error;
    }
  }

  async createCounterOrders(req: Request, res: Response) {
    const input = parseInput(newOrderInput, req.body);
    const data = await outletWrite(req, ["bill.create", "order.create", "order.send"], "billing.counter.open", input, (db, actor, outletSlug) =>
      openCounterBilling(db, actor, outletSlug, input),
    );
    respond.created(res, { data });
  }

  async issueReceipt(req: Request, res: Response) {
    const billSlug = outletParam(req, "billSlug");
    const input = parseInput(issueInput, req.body);
    try {
      const data = await outletWrite(req, "invoice.issue", "billing.receipt", { billSlug, input }, (db, actor, outletSlug) =>
        issueReceipt(db, actor, outletSlug, billSlug, input.expectedVersion),
      );
      respond.created(res, { data });
    } catch (error) {
      if (isPrismaError(error, "P2002")) throw new Problem(409, "BILL_CHANGED", "Refresh to see the current receipt.");
      throw error;
    }
  }
}

export default new BillingController();
