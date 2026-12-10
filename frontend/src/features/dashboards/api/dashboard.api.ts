import type { ApiSuccessResponse } from "@/shared/api";
import { api } from "@/lib/api";
import type { DashboardRange,DashboardSummary } from "@/features/dashboards/types/dashboard.types";

export const dashboardsService = {
  async getSummary(
    outletSlug?: string,
    range: DashboardRange = "today",
    signal?: AbortSignal,
  ): Promise<DashboardSummary> {
    const response = await api.get<ApiSuccessResponse<DashboardSummary>>("/dashboards/summary", {
      params: {
        ...(outletSlug ? { outletSlug } : {}),
        range,
      },
      signal,
    });
    return response.data.data;
  },
};
