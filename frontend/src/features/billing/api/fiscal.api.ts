import type { ApiSuccessResponse } from "@/shared/api";
import type { FiscalDocument } from "@/features/billing/types/fiscal.types";
import type { FiscalPreview } from "@/features/billing/types/fiscal.types";
import { api } from "@/lib/api";

const fiscalUrl = (outlet: string) => `/outlets/${encodeURIComponent(outlet)}/billing/fiscal`;

export const fiscalService = {
  async list(outlet: string, signal?: AbortSignal) {
    return (await api.get<ApiSuccessResponse<FiscalDocument[], { liveEnabled: boolean; preparationEnabled: boolean }>>(fiscalUrl(outlet), { signal })).data;
  },
  async preview(outlet: string, slug: string, signal?: AbortSignal) {
    return (await api.get<ApiSuccessResponse<FiscalPreview>>(`${fiscalUrl(outlet)}/${encodeURIComponent(slug)}`, { signal })).data.data;
  },
  async pdf(outlet: string, slug: string, format: "thermal" | "a4") {
    return (await api.get<Blob>(`${fiscalUrl(outlet)}/${encodeURIComponent(slug)}/pdf`,
      { params: { format }, responseType: "blob" })).data;
  },
};
