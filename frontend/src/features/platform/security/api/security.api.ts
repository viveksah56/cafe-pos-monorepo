import type { ApiSuccessResponse } from "@/shared/api";
import { api } from "@/lib/api";

export type AdminRow = { slug: string; email: string; name: string; active: boolean; mfaEnabled: boolean };
export type SecurityEventRow = { slug: string; action: string; outcome: string; actorSlug: string; targetKind: string | null; targetSlug: string | null; createdAt: string };

export const platformSecurityService = {
  async listAdministrators(signal?: AbortSignal): Promise<AdminRow[]> {
    const res = await api.get<ApiSuccessResponse<AdminRow[]>>("/platform/administrators", { signal });
    return res.data.data;
  },

  async listSecurityEvents(signal?: AbortSignal): Promise<SecurityEventRow[]> {
    const res = await api.get<ApiSuccessResponse<SecurityEventRow[]>>("/platform/security/events", { signal });
    return res.data.data;
  },
};
