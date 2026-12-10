import type { ApiSuccessResponse } from "@/shared/api";
import { api } from "@/lib/api";
import type { BusinessProfile } from "@/features/tenants/types/business.types";

export const businessService = {
  async getBusiness(signal?: AbortSignal): Promise<BusinessProfile> {
    const response = await api.get<ApiSuccessResponse<BusinessProfile>>("/business", { signal });
    return response.data.data;
  },

  async updateBusiness(
    input: Partial<Omit<BusinessProfile, "slug">>,
    csrfToken: string,
  ): Promise<BusinessProfile> {
    const response = await api.patch<ApiSuccessResponse<BusinessProfile>>("/business", input, {
      headers: {
        "X-CSRF-Token": csrfToken,
        "Idempotency-Key": crypto.randomUUID(),
      },
    });
    return response.data.data;
  },
};
