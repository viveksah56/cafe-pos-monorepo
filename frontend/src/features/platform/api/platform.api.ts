import type { ApiSuccessResponse } from "@/shared/api";
import { api } from "@/lib/api";
import type { PlatformOverview } from "@/features/platform/types/platform.types";

export const platformService = {
  async getPlatformOverview(signal?: AbortSignal): Promise<PlatformOverview> {
    const response = await api.get<ApiSuccessResponse<PlatformOverview>>("/platform/overview", {
      signal,
    });
    return response.data.data;
  },

  async updateTenantStatus(
    slug: string,
    status: "active" | "suspended",
    csrfToken: string,
  ): Promise<{ slug: string; status: string }> {
    const response = await api.patch<ApiSuccessResponse<{ slug: string; status: string }>>(
      `/platform/businesses/${encodeURIComponent(slug)}/status`,
      { status },
      { headers: { "X-CSRF-Token": csrfToken } },
    );
    return response.data.data;
  },
};
