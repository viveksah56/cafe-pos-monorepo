import type { ApiSuccessResponse } from "@/shared/api";
import type { GatewayRow } from "@/features/payments/types/merchant-config.types";
import { api } from "@/lib/api";
import type { GatewayProvider } from "@/features/billing/types/billing.types";

type GatewayInput = Pick<GatewayRow, "mode" | "enabled" | "merchantId"> & { secretKey?: string };
const path = (outlet: string) => "/outlets/" + encodeURIComponent(outlet) + "/billing/gateways";

export const merchantConfigService = {
  async list(outlet: string, signal?: AbortSignal) {
    return (await api.get<ApiSuccessResponse<GatewayRow[], { supportedProviders: GatewayProvider[] }>>(
      path(outlet), { signal },
    )).data;
  },

  async save(outlet: string, provider: GatewayProvider, input: GatewayInput, csrfToken: string, key: string) {
    await api.put(path(outlet) + "/" + provider, input, {
      headers: { "X-CSRF-Token": csrfToken, "Idempotency-Key": key },
    });
  },
};
