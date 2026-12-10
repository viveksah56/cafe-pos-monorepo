import type { Request, Response } from "express";
import { respond } from "@/shared/http/api-response";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { parseInput, slugSchema } from "@/shared/validation/input";
import {
  bootstrapSync,
  listSyncConflicts,
  resolveSyncConflict,
  submitSyncOperations,
} from "@/modules/synchronization/services/sync.service";
import type {
  ResolveSyncConflictInput,
  SubmitSyncOperationsInput,
} from "@/modules/synchronization/types/sync.types";

class SyncController {
  async bootstrap(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const outletSlug = parseInput(slugSchema, req.params.outletSlug, "Invalid outlet slug");
    respond.success(res, { data: await bootstrapSync(actor, outletSlug) });
  }

  async submitOperations(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const outletSlug = parseInput(slugSchema, req.params.outletSlug, "Invalid outlet slug");
    const body = res.locals.validatedBody as SubmitSyncOperationsInput;
    respond.success(res, { data: await submitSyncOperations(actor, outletSlug, body, req) });
  }

  async listConflicts(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const outletSlug = parseInput(slugSchema, req.params.outletSlug, "Invalid outlet slug");
    respond.success(res, { data: await listSyncConflicts(actor, outletSlug) });
  }

  async resolveConflict(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const outletSlug = parseInput(slugSchema, req.params.outletSlug, "Invalid outlet slug");
    const conflictSlug = parseInput(slugSchema, req.params.conflictSlug, "Invalid conflict slug");
    const body = res.locals.validatedBody as ResolveSyncConflictInput;
    respond.success(res, { data: await resolveSyncConflict(actor, outletSlug, conflictSlug, body, req) });
  }
}

export const syncController = new SyncController();
export default syncController;
