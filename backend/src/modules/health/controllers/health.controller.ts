import { respond } from "@/shared/http/api-response";
import type { Request, Response } from "express";
import { getLivenessStatus, getReadinessStatus } from "../services/health.service.js";

class HealthController {
  live(_req: Request, res: Response) {
    respond.success(res, { data: getLivenessStatus() });
  }

  async ready(_req: Request, res: Response) {
    respond.success(res, { data: await getReadinessStatus() });
  }
}

const healthController = new HealthController();
export default healthController;
