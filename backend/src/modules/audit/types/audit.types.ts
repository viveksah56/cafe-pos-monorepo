import type { z } from "zod";
import type { auditQuerySchema, auditSummaryQuerySchema } from "../schema/audit.schema.js";

export type AuditQueryInput = z.infer<typeof auditQuerySchema>;
export type AuditSummaryQueryInput = z.infer<typeof auditSummaryQuerySchema>;
export type { AuditActorType, AuditEntry, AuditOutcome } from "../services/audit.service.js";
