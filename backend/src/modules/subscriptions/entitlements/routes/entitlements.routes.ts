import { Router } from "express";
import type { Request, Response } from "express";
import { staffRequest } from "@/modules/access-control/services/auth-policy";
import { Problem } from "@/error/app.error";
import { prisma } from "@/infrastructure/database/client";
import { serializableTransaction } from "@/infrastructure/database/transactions";
import { parseInput, slugSchema } from "@/shared/validation/input";
import { respond } from "@/shared/http/api-response";
import { entitlementSummary } from "../services/entitlements.service.js";

export const entitlementRoutes = Router();

const read = (usageOnly: boolean) => async (req: Request, res: Response) => {
  const actor = await staffRequest(req, "outlet.read");
  const slug = parseInput(slugSchema, req.params.businessSlug);
  if (slug !== actor.businessSlug) throw new Problem(404, "SUBSCRIPTION_NOT_FOUND", "Subscription account not found.");
  const owner = actor.roleSlug === "role-owner";
  if (usageOnly && !owner) throw new Problem(403, "SUBSCRIPTION_ACCESS_DENIED", "Only the owner can view business usage.");
  const data = owner ? await serializableTransaction(db => entitlementSummary(db, slug, true))
    : await entitlementSummary(prisma, slug, false);
  if (usageOnly) respond.success(res, { code: "SUBSCRIPTION_USAGE_FETCHED", data: data.limits });
  else respond.success(res, { code: "ENTITLEMENTS_FETCHED", data });
};

entitlementRoutes.get("/businesses/:businessSlug/subscription/entitlements", read(false));
entitlementRoutes.get("/businesses/:businessSlug/subscription/usage", read(true));
