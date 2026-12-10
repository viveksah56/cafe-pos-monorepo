import type { ApiSuccessResponse } from "@/shared/api";
import { api } from "@/lib/api";

export const reportsService = {
  async getOutletSummary<T>(queryString: string, signal?: AbortSignal): Promise<T[]> {
    const response = await api.get<ApiSuccessResponse<T[]>>(`/reports/outlet-summary?${queryString}`, {
      signal,
    });
    return response.data.data;
  },

  async exportOutletSummaryCsv(queryString: string): Promise<Blob> {
    const response = await api.get<Blob>(`/reports/outlet-summary?${queryString}&export=csv`, {
      responseType: "blob",
    });
    return response.data;
  },
};
