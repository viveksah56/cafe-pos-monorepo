import type { Request, Response } from "express";
import { respond } from "@/shared/http/api-response";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { parseInput, slugSchema } from "@/shared/validation/input";
import {
  awardLoyaltyPoints,
  createLoyaltyProgram,
  getCustomerLoyalty,
  listLoyaltyPrograms,
  redeemLoyaltyPoints,
} from "@/modules/loyalty/services/loyalty.service";
import type {
  CreateLoyaltyProgramInput,
  LoyaltyEarnInput,
  LoyaltyRedeemInput,
} from "@/modules/loyalty/types/loyalty.types";

class LoyaltyController {
  async listPrograms(_req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    respond.success(res, { data: await listLoyaltyPrograms(actor) });
  }

  async createProgram(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const body = res.locals.validatedBody as CreateLoyaltyProgramInput;
    respond.created(res, { data: await createLoyaltyProgram(actor, body, req) });
  }

  async getCustomerLoyalty(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const customerSlug = parseInput(slugSchema, req.params.customerSlug, "Invalid customer slug");
    respond.success(res, { data: await getCustomerLoyalty(actor, customerSlug) });
  }

  async earn(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const outletSlug = parseInput(slugSchema, req.params.outletSlug, "Invalid outlet slug");
    const body = res.locals.validatedBody as LoyaltyEarnInput;
    respond.success(res, { data: await awardLoyaltyPoints(actor, outletSlug, body, req) });
  }

  async redeem(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const outletSlug = parseInput(slugSchema, req.params.outletSlug, "Invalid outlet slug");
    const body = res.locals.validatedBody as LoyaltyRedeemInput;
    respond.success(res, { data: await redeemLoyaltyPoints(actor, outletSlug, body, req) });
  }
}

export const loyaltyController = new LoyaltyController();
export default loyaltyController;
