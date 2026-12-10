import { requireFeature } from "@/modules/subscriptions/entitlements/services/entitlements.service";
import { prisma } from "@/infrastructure/database/client";
import { respond } from "@/shared/http/api-response";
import type { Request, Response } from "express";
import { Problem } from "@/error/index";
import { parseInput } from "@/shared/validation/input";
import { requirePermission, staffRequest } from "@/modules/access-control/services/auth-policy";
import { outletSummaryQuerySchema } from "@/modules/reports/outlet-summary/schema/outlet-summary.schema";
import { formatOutletSummaryCsv, getOutletSummary } from "@/modules/reports/outlet-summary/services/outlet-summary.service";

class OutletSummaryController {
  async getSummary(req: Request, res: Response) {
    const actor = await staffRequest(req, "reports.sales.read");
    const input = parseInput(outletSummaryQuerySchema, req.query);
    const from = new Date(input.from);
    const to = new Date(input.to);
    if (to < from || to.getTime() - from.getTime() > 90 * 86_400_000) {
      throw new Problem(400, "REPORT_DATE_RANGE", "Select an inclusive range of up to 91 business dates.");
    }
    if (input.export) requirePermission(actor, "reports.export");
    else await requireFeature(prisma, actor.businessSlug, "advanced_reports");

    const data = await getOutletSummary(actor, from, to);
    if (input.export) {
      res.type("text/csv").attachment("cafe-pos-outlet-summary.csv").send(formatOutletSummaryCsv(data));
      return;
    }
    respond.success(res, { data });
  }
}

const outletSummaryController = new OutletSummaryController();
export default outletSummaryController;
