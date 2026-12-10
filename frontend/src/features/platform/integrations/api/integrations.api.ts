import type { ApiSuccessResponse } from "@/shared/api";
import { api } from "@/lib/api";

export type IntegrationsPayload = {
  paymentProviders: { provider: string; implemented: boolean; sandboxQualified: boolean; productionQualified: boolean; status: string }[];
  configuredMerchantGateways: number;
  fiscal: { authority: string; totalRecords: number; failedSubmissions: number };
};

export const platformIntegrationsService = {
  async getSummary(signal?: AbortSignal): Promise<IntegrationsPayload> {
    const res = await api.get<ApiSuccessResponse<IntegrationsPayload>>("/platform/integrations/summary", { signal });
    return res.data.data;
  },
};
