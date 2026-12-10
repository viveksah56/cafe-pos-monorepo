import { settlementOutletScope } from "../services/settlement-scope.js";
import { respond } from "@/shared/http/api-response";
import { listSettlements } from "@/modules/payments/settlements/repositories/settlements.repository";
import { reconcileSettlement } from "@/modules/payments/settlements/services/settlements.service";
import type { Request, Response } from "express";
import { prisma } from "../../../../infrastructure/database/client.js";
import { Problem } from "@/error/index";
import { parseInput } from "@/shared/validation/input";
import { isPrismaError } from "@/error/prisma.error";
import { settlementInputSchema, settlementMethodSchema } from "@/modules/payments/settlements/schema/settlements.schema";
import { isoDate } from "@/shared/date/business-date";
import { outletRead, outletWrite } from "@/modules/outlets/services/outlet-policy";

function mapUnmatchedRow(entry: { slug: string; business_date: Date; amount_paisa: number; reference: string | null }) {
  return { slug: entry.slug, date: isoDate(entry.business_date), amountPaisa: entry.amount_paisa, reference: entry.reference };
}

class SettlementsController {
  async list(req: Request, res: Response) {
    const { outletSlug } = await outletRead(req, "finance.settle");
    const rows = await listSettlements(outletSlug);
    respond.success(res, {
      data: rows.map((row) => ({
        slug: row.slug,
        method: row.method,
        depositReference: row.deposit_reference,
        settlementDate: isoDate(row.settlement_date),
        grossPaisa: row.gross_paisa,
        refundPaisa: row.refund_paisa,
        feePaisa: row.fee_paisa,
        netPaisa: row.net_paisa,
        tenders: row._count.billing_tenders,
        refunds: row._count.billing_refunds,
      })),
    });
  }

  async unmatched(req: Request, res: Response) {
    const { outletSlug } = await outletRead(req, "finance.settle");
    const selected = parseInput(settlementMethodSchema, req.query.method);
    const select = { slug: true, business_date: true, amount_paisa: true, reference: true } as const;
    const outlet = settlementOutletScope(outletSlug);
    const where = { method: selected, settlement_slug: null };
    const [tenders, refunds] = await Promise.all([
      prisma.billing_tenders.findMany({ where: { ...where, ...outlet.tender, status: "confirmed" }, select, orderBy: [{ business_date: "asc" }, { slug: "asc" }], take: 100 }),
      prisma.billing_refunds.findMany({ where: { ...where, ...outlet.refund }, select, orderBy: [{ business_date: "asc" }, { slug: "asc" }], take: 100 }),
    ]);
    respond.success(res, { data: { tenders: tenders.map(mapUnmatchedRow), refunds: refunds.map(mapUnmatchedRow) } });
  }

  async create(req: Request, res: Response) {
    const input = parseInput(settlementInputSchema, req.body);
    try {
      const data = await outletWrite(req, "finance.settle", "billing.settle", input, (db, actor, outletSlug) =>
        reconcileSettlement(db, actor, outletSlug, input),
      );
      respond.created(res, { data });
    } catch (error) {
      if (isPrismaError(error, "P2002")) throw new Problem(409, "DEPOSIT_REFERENCE_EXISTS", "This deposit reference is already reconciled.");
      throw error;
    }
  }
}

const settlementsController = new SettlementsController();
export default settlementsController;
