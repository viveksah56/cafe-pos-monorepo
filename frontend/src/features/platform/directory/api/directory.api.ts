import type { ApiSuccessResponse } from "@/shared/api";
import { api } from "@/lib/api";

export type OutletRow = { slug: string; name: string; businessName: string; status: string; registerCount: number; deviceCount: number };
export type UserRow = { slug: string; email: string; name: string; roleSlug: string; active: boolean; mfaEnabled: boolean; businessName: string };
export type DeviceRow = { slug: string; label: string; status: string; outletName: string; businessName: string };

export const platformDirectoryService = {
  async listOutlets(signal?: AbortSignal): Promise<OutletRow[]> {
    const res = await api.get<ApiSuccessResponse<OutletRow[]>>("/platform/outlets", { signal });
    return res.data.data;
  },

  async listUsers(search?: string, signal?: AbortSignal): Promise<UserRow[]> {
    const res = await api.get<ApiSuccessResponse<UserRow[]>>("/platform/users", {
      params: search?.trim() ? { search: search.trim() } : {},
      signal,
    });
    return res.data.data;
  },

  async listDevices(signal?: AbortSignal): Promise<DeviceRow[]> {
    const res = await api.get<ApiSuccessResponse<DeviceRow[]>>("/platform/devices", { signal });
    return res.data.data;
  },

  async setUserStatus(userSlug: string, active: boolean): Promise<void> {
    await api.post(
      `/platform/users/${userSlug}/${active ? "reactivate" : "suspend"}`,
      { reason: "Platform admin action" },
      { headers: { "Idempotency-Key": crypto.randomUUID() } }
    );
  },

  async revokeDevice(deviceSlug: string): Promise<void> {
    await api.post(
      `/platform/devices/${deviceSlug}/revoke`,
      { reason: "Platform admin revocation" },
      { headers: { "Idempotency-Key": crypto.randomUUID() } }
    );
  },
};
