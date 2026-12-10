import { respond } from "@/shared/http/api-response";
import { refundCashReceipt } from "@/modules/billing/receipts/services/cash-refunds.service";
import { listReceiptHistory } from "@/modules/billing/receipts/repositories/receipts.repository";
import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/client";
import { Problem } from "@/error/index";
import { pageQuery, pageResult } from "@/shared/http/pagination";
import { parseInput } from "@/shared/validation/input";
import { isPrismaError } from "@/error/prisma.error";
import { cashReversalSchema } from "@/modules/cash-register/schema/cash.schema";
import { outletParam, outletRead, outletWrite } from "@/modules/outlets/services/outlet-policy";

import { readReceipt } from "@/modules/billing/receipts/services/receipts.service";
import { outletParam as slug, outletRead as read } from "@/modules/outlets/services/outlet-policy";

class ReceiptsController {
  async listReceipts(req: Request, res: Response) {
    const { actor, outletSlug } = await outletRead(req, "invoice.view");
    const q = parseInput(z.string().trim().max(160).optional(), req.query.q);
    const scope = [actor.userSlug, outletSlug, q ?? ""].join(":");
    const { limit, after } = pageQuery({ limit: req.query.limit, cursor: req.query.cursor }, scope);
    const rows = await listReceiptHistory(outletSlug, q, after, limit);
    respond.success(res, pageResult(rows.map((row) => {
      const refundedPaisa = -(row.drawer_movements?.amount_paisa ?? 0) + row.billing_refunds.reduce((sum, refund) => sum + refund.amount_paisa, 0);
      return {
        slug: row.slug,
        number: row.number,
        totalPaisa: row.total_paisa,
        issuedAt: row.issued_at.toISOString(),
        billSlug: row.bill_slug,
        refundedPaisa,
        refunded: refundedPaisa > 0 && refundedPaisa === row.total_paisa,
      };
    }), limit, scope));
  }

  async refundReceipt(req: Request, res: Response) {
    const receiptSlug = outletParam(req, "receiptSlug");
    const input = parseInput(cashReversalSchema, req.body);
    try {
      const data = await outletWrite(req, ["refund.create", "approval.decide"], "receipt.refund", { receiptSlug, input }, (db, actor, outletSlug) =>
        refundCashReceipt(db, actor, outletSlug, receiptSlug, input),
      );
      respond.created(res, { data });
    } catch (error) {
      if (isPrismaError(error, "P2002")) throw new Problem(409, "REFUND_UNAVAILABLE", "A refund already exists for this receipt.");
      throw error;
    }
  }

  async getReceipt(req: Request, res: Response) {
    const { outletSlug } = await read(req, "invoice.view");
    respond.success(res, { data: await readReceipt(prisma, outletSlug, slug(req, "receiptSlug")) });
  }
}

export default new ReceiptsController();
