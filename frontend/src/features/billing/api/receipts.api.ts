import type { CursorPage } from "@/shared/api";
import { api } from "@/lib/api";

export const receiptsService = {
  async listReceipts<T>(outlet: string, queryString: string, signal?: AbortSignal) {
    const response = await api.get<CursorPage<T>>(
      `/outlets/${encodeURIComponent(outlet)}/counter/receipts?${queryString}`,
      { signal },
    );
    return response.data;
  },
};
