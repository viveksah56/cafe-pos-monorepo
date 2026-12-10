import { api, hasStatus } from "@/lib/api";
import type { ApiSuccessResponse, CursorPage } from "@/shared/api";
import type { CreateOutletInput, Outlet, UpdateOutletInput } from "@/features/outlets/types/outlet.types";

export type OutletPage = CursorPage<Outlet>;

export const outletsService = {
  async listOutlets(cursor: string | null, compact: boolean, signal?: AbortSignal) {
    return (await api.get<OutletPage>("/outlets", {
      params: { limit: 100, cursor, ...(compact ? { compact: "true" } : {}) }, signal,
    })).data;
  },
  async getOutlet(slug: string, signal?: AbortSignal) {
    try {
      return (await api.get<ApiSuccessResponse<Outlet>>(`/outlets/${encodeURIComponent(slug)}`, {
        signal, params: { compact: "true" },
      })).data.data;
    } catch (error) {
      if (hasStatus(error, 404)) return null;
      throw error;
    }
  },
  async createOutlet(input: CreateOutletInput, csrf: string) {
    return (await api.post<ApiSuccessResponse<Outlet>>("/outlets", input, {
      headers: { "X-CSRF-Token": csrf, "Idempotency-Key": crypto.randomUUID() },
    })).data.data;
  },
  async updateOutlet(slug: string, input: UpdateOutletInput, csrf: string) {
    return (await api.patch<ApiSuccessResponse<Outlet>>(`/outlets/${encodeURIComponent(slug)}`, input, {
      headers: { "X-CSRF-Token": csrf, "Idempotency-Key": crypto.randomUUID() },
    })).data.data;
  },
};
