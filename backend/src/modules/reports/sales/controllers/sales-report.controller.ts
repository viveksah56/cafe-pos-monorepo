import { respond } from "@/shared/http/api-response";
import type { Request, Response } from "express";
import { readCashSales } from "@/modules/reports/sales/repositories/sales-report.repository";
import { Problem } from "@/error/index";
import { requirePermission } from "@/modules/access-control/services/auth-policy";
import { parseInput } from "@/shared/validation/input";
import { outletRead } from "@/modules/outlets/services/outlet-policy";
import { salesReportQuerySchema } from "@/modules/reports/sales/schema/sales-report.schemas";

class SalesReportController {
  async salesReport(req: Request, res: Response) {
    const { actor, outletSlug } = await outletRead(req, "reports.sales.read");
    const query = parseInput(salesReportQuerySchema, req.query);
    const start = new Date(query.from);
    const end = new Date(query.to);
    if (end < start || end.getTime() - start.getTime() > 90 * 86400_000) {
      throw new Problem(400, "REPORT_DATE_RANGE", "Select a date range of up to 91 days.");
    }
    if (query.export) requirePermission(actor, "reports.export");

    const rows = await readCashSales(outletSlug, start, end);
    const data = rows.map(({ day, sales, count, refunds }) => ({
      day,
      grossPaisa: Number(sales),
      receipts: Number(count),
      refundPaisa: Number(refunds),
      netPaisa: Number(sales - refunds),
    }));
    if (query.export) {
      res.type("text/csv").attachment("cafe-pos-sales.csv").send(
        ["business_date,receipt_count,gross_paisa,refund_paisa,net_paisa",
          ...data.map((row) => [row.day, row.receipts, row.grossPaisa, row.refundPaisa, row.netPaisa].join(","))].join("\r\n"),
      );
      return;
    }
    respond.success(res, { data });
  }
}

export default new SalesReportController();
