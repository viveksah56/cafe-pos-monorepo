import { Router } from "express";
import { requireStaffPermission } from "@/middleware/auth.middleware";
import { validateBody, validateQuery } from "@/middleware/validation.middleware";
import auditController from "@/modules/audit/controllers/audit.controller";
import { auditQuerySchema, auditSummaryQuerySchema } from "@/modules/audit/schema/audit.schema";
import {
  archiveBatchCreateSchema,
  legalHoldCreateSchema,
  retentionPolicySchema,
} from "@/modules/audit/retention/schema/retention.schemas";
import { auditExportCreateSchema } from "@/modules/audit/exports/schema/export.schemas";

export const auditRoutes = Router();

auditRoutes.get(
  "/",
  requireStaffPermission("audit.read"),
  validateQuery(auditQuerySchema, "Invalid audit query filters"),
  auditController.list,
);
auditRoutes.get(
  "/summary",
  requireStaffPermission("audit.read"),
  validateQuery(auditSummaryQuerySchema, "Invalid outlet slug"),
  auditController.summary,
);
auditRoutes.get(
  "/retention",
  requireStaffPermission("audit.read"),
  auditController.getRetention,
);
auditRoutes.put(
  "/retention",
  requireStaffPermission("audit.read"),
  validateBody(retentionPolicySchema, "Invalid retention policy"),
  auditController.updateRetention,
);
auditRoutes.post(
  "/retention/dry-run",
  requireStaffPermission("audit.read"),
  auditController.retentionDryRun,
);
auditRoutes.get(
  "/legal-holds",
  requireStaffPermission("audit.read"),
  auditController.getLegalHolds,
);
auditRoutes.post(
  "/legal-holds",
  requireStaffPermission("audit.read"),
  validateBody(legalHoldCreateSchema, "Invalid legal hold payload"),
  auditController.createLegalHold,
);
auditRoutes.post(
  "/legal-holds/:holdSlug/release",
  requireStaffPermission("audit.read"),
  auditController.releaseHold,
);
auditRoutes.get(
  "/archives",
  requireStaffPermission("audit.read"),
  auditController.getArchives,
);
auditRoutes.post(
  "/archives",
  requireStaffPermission("audit.read"),
  validateBody(archiveBatchCreateSchema, "Invalid archive date range"),
  auditController.createArchive,
);
auditRoutes.get(
  "/exports",
  requireStaffPermission("reports.export"),
  auditController.getExports,
);
auditRoutes.post(
  "/exports",
  requireStaffPermission("reports.export"),
  validateBody(auditExportCreateSchema, "Invalid audit export filters"),
  auditController.createExport,
);
auditRoutes.get(
  "/exports/:exportSlug/download",
  requireStaffPermission("reports.export"),
  auditController.downloadExport,
);

export default auditRoutes;
