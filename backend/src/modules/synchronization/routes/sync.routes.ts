import { Router } from "express";
import { requireStaffPermission } from "@/middleware/auth.middleware";
import { validateBody } from "@/middleware/validation.middleware";
import { syncController } from "@/modules/synchronization/controllers/sync.controller";
import {
  resolveSyncConflictSchema,
  submitSyncOperationsSchema,
} from "@/modules/synchronization/schema/sync.schema";

export const syncRoutes = Router({ mergeParams: true });

syncRoutes.get("/sync/bootstrap", requireStaffPermission("order.create"), (req, res) =>
  syncController.bootstrap(req, res),
);

syncRoutes.post(
  "/sync/operations",
  requireStaffPermission("order.create"),
  validateBody(submitSyncOperationsSchema, "Invalid sync operation batch"),
  (req, res) => syncController.submitOperations(req, res),
);

syncRoutes.get("/sync/conflicts", requireStaffPermission("order.create"), (req, res) =>
  syncController.listConflicts(req, res),
);

syncRoutes.post(
  "/sync/conflicts/:conflictSlug/resolve",
  requireStaffPermission("order.create"),
  validateBody(resolveSyncConflictSchema, "Invalid conflict resolution"),
  (req, res) => syncController.resolveConflict(req, res),
);
