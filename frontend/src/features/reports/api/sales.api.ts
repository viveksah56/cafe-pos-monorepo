import { api } from "@/lib/api";

export const salesService = {
  async exportSalesCsv(outlet: string, path: string): Promise<Blob> {
    const response = await api.get<Blob>(`/outlets/${encodeURIComponent(outlet)}${path}&export=csv`, {
      responseType: "blob",
    });
    return response.data;
  },
};
