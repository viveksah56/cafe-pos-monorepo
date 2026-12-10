import { requireFeature } from "@/modules/subscriptions/entitlements/services/entitlements.service";
import { respond } from "@/shared/http/api-response";
import type { Request, Response } from "express";
import { command } from "@/infrastructure/database/idempotent-command";
import { commandScope, staffMutation } from "@/modules/access-control/services/auth-policy";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { extractDeviceInfo } from "@/modules/devices/services/device-info";
import type { businessUpdateSchema } from "@/modules/tenants/schema/business.schemas";
import { getBusinessProfile, updateBusinessProfile } from "@/modules/tenants/services/business.service";

class BusinessController {
  async get(_req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    respond.success(res, { data: await getBusinessProfile(actor.businessSlug) });
  }

  async update(req: Request, res: Response) {
    const input = res.locals.validatedBody as ReturnType<typeof businessUpdateSchema.parse>;
    const key = res.locals.idempotencyKey as string;
    const device = extractDeviceInfo(req);

    const data = await staffMutation(req, "outlet.settings.manage", (tx, actor) =>
      command(tx, commandScope(actor), "business.update", key, input, async () => {
        if (["logoUrl", "accentColor", "tagline"].some(field => Object.hasOwn(input, field))) {
          await requireFeature(tx, actor.businessSlug, "custom_branding");
        }
        return updateBusinessProfile(tx, actor, input, device);
      }),
    );
    respond.success(res, { data });
  }
}

export const businessController = new BusinessController();
