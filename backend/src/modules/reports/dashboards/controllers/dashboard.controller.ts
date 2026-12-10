import { respond } from "@/shared/http/api-response";
import type { Request, Response } from "express";
import { parseInput, slugSchema } from "@/shared/validation/input";
import { requireOutlet, staffRequest } from "@/modules/access-control/services/auth-policy";

import { summarizeDashboard, type DateRange } from "@/modules/reports/dashboards/services/dashboard.service";
import { readPlatformDashboard } from "@/modules/reports/dashboards/services/platform.dashboard";
import { readRoleDashboardSummary } from "@/modules/reports/dashboards/services/role.dashboard";

function parseRange(raw: unknown): DateRange {
  if (raw === "yesterday" || raw === "7d") return raw;
  return "today";
}

class DashboardController {
  async summary(req: Request, res: Response) {
    const actor = await staffRequest(req, "outlet.read");
    const requestedOutlet = req.query.outletSlug
      ? parseInput(slugSchema, req.query.outletSlug, "Invalid outlet slug")
      : undefined;
    if (requestedOutlet) requireOutlet(actor, requestedOutlet);

    const range = parseRange(req.query.range);
    respond.success(res, { data: await summarizeDashboard(actor, range, requestedOutlet) });
  }

  async platform(req: Request, res: Response) {
    await staffRequest(req, "platform.manage");
    respond.success(res, { data: await readPlatformDashboard() });
  }

  async roleSummary(req: Request, res: Response) {
    const actor = await staffRequest(req, "outlet.read");
    const requestedOutlet = req.query.outletSlug
      ? parseInput(slugSchema, req.query.outletSlug, "Invalid outlet slug")
      : undefined;
    if (requestedOutlet) requireOutlet(actor, requestedOutlet);
    respond.success(res, { data: await readRoleDashboardSummary(actor, requestedOutlet) });
  }
}

export default new DashboardController();
