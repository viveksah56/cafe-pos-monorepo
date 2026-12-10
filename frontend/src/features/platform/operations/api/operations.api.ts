import type { ApiSuccessResponse } from "@/shared/api";
import { api } from "@/lib/api";

export type OperationsHealth = {
  apiStatus: string;
  databaseStatus: string;
  dbLatencyMs: number;
  uptimeSeconds: number;
  memoryRssMb: number;
  auditEventsTotal: number;
  retentionPoliciesConfigured: number;
  timestamp: string;
};

export const platformOperationsService = {
  async getHealth(signal?: AbortSignal): Promise<OperationsHealth> {
    const res = await api.get<ApiSuccessResponse<OperationsHealth>>("/platform/operations/health", { signal });
    return res.data.data;
  },
};
