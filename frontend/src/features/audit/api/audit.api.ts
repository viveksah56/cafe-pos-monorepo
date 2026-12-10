import type { CursorPage, ApiSuccessResponse } from "@/shared/api";
import { api } from "@/lib/api";
import type { AuditExportResult,AuditFilters,AuditLog,AuditRetentionPolicy,AuditSummary } from "@/features/audit/types/audit.types";

export const auditService = {
  async listLogs(
    filters: AuditFilters,
    cursor: string | null,
    signal?: AbortSignal,
  ): Promise<CursorPage<AuditLog>> {
    const response = await api.get<CursorPage<AuditLog>>(
      "/audit",
      {
        params: {
          limit: 50,
          cursor,
          ...(filters.outcome ? { outcome: filters.outcome } : {}),
          ...(filters.actorType ? { actorType: filters.actorType } : {}),
          ...(filters.q?.trim() ? { q: filters.q.trim() } : {}),
        },
        signal,
      },
    );
    return response.data;
  },

  async getSummary(signal?: AbortSignal): Promise<AuditSummary> {
    const response = await api.get<ApiSuccessResponse<AuditSummary>>("/audit/summary", { signal });
    return response.data.data;
  },

  async getRetention(signal?: AbortSignal): Promise<AuditRetentionPolicy> {
    const response = await api.get<ApiSuccessResponse<AuditRetentionPolicy>>("/audit/retention", { signal });
    return response.data.data;
  },

  async createExport(input: AuditFilters & { format: "json" | "csv" }): Promise<AuditExportResult> {
    const response = await api.post<ApiSuccessResponse<AuditExportResult>>("/audit/exports", input);
    return response.data.data;
  },
};
