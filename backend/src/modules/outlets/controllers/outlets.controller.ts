import { respond } from "@/shared/http/api-response";
import type { Request, Response } from "express";
import { validationError } from "@/error/validation.error";
import { command } from "@/infrastructure/database/idempotent-command";
import { parseInput, slugSchema } from "@/shared/validation/input";
import { commandScope, requireOutlet, staffMutation } from "@/modules/access-control/services/auth-policy";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { extractDeviceInfo } from "@/modules/devices/services/device-info";
import { createOutletSchema, outletPageParamsSchema, updateOutletSchema } from "@/modules/outlets/schema/outlets.schema";
import { createOutlet, getOutlet, listOutlets, updateOutlet } from "@/modules/outlets/services/outlets.service";

class OutletController {
  async list(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const page = outletPageParamsSchema.safeParse(req.query);
    if (!page.success) throw validationError(page.error, "The outlet page options are invalid", "INVALID_PAGE");

    respond.success(res, await listOutlets(actor, page.data));
  }

  async create(req: Request, res: Response) {
    const input = res.locals.validatedBody as ReturnType<typeof createOutletSchema.parse>;
    const key = res.locals.idempotencyKey as string;
    const device = extractDeviceInfo(req);

    const data = await staffMutation(req, "outlet.create", (tx, actor) =>
      command(tx, commandScope(actor), "outlet.create", key, input, () => createOutlet(tx, actor, input, device)),
    );
    respond.created(res, { data });
  }

  async get(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const outletSlug = parseInput(slugSchema, req.params.outletSlug, "Invalid outlet slug");
    requireOutlet(actor, outletSlug);
    respond.success(res, { data: await getOutlet(actor, outletSlug, req.query.compact === "true") });
  }

  async update(req: Request, res: Response) {
    const outletSlug = parseInput(slugSchema, req.params.outletSlug, "Invalid outlet slug");
    const input = res.locals.validatedBody as ReturnType<typeof updateOutletSchema.parse>;
    const key = res.locals.idempotencyKey as string;
    const device = extractDeviceInfo(req);

    const data = await staffMutation(req, "outlet.settings.manage", (tx, actor) => {
      requireOutlet(actor, outletSlug);
      return command(tx, commandScope(actor), "outlet.settings.update", key, { outletSlug, input },
        () => updateOutlet(tx, actor, outletSlug, input, device));
    });
    respond.success(res, { data });
  }
}

export const outletController = new OutletController();
