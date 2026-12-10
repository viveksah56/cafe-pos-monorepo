import { respond } from "@/shared/http/api-response";
import type { Request, Response } from "express";
import { z } from "zod";
import { parseInput, slugSchema } from "@/shared/validation/input";
import { staffMutation } from "@/modules/access-control/services/auth-policy";
import { extractDeviceInfo } from "@/modules/devices/services/device-info";
import { getPlatformOverview, setTenantStatus } from "@/modules/platform/services/platform.service";

const statusBodySchema = z.strictObject({
  status: z.enum(["active", "suspended"]),
});

class PlatformController {
  async overview(_req: Request, res: Response) {
    respond.success(res, { data: await getPlatformOverview() });
  }

  async updateTenantStatus(req: Request, res: Response) {
    const businessSlug = parseInput(slugSchema, req.params.businessSlug, "Invalid business slug");
    const { status } = parseInput(statusBodySchema, req.body, "Invalid tenant status");
    const device = extractDeviceInfo(req);

    const data = await staffMutation(req, "platform.manage", (tx, actor) =>
      setTenantStatus(tx, actor, businessSlug, status, device),
    );
    respond.success(res, { data });
  }
}

export default new PlatformController();
