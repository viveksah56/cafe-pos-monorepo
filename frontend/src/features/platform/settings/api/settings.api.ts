import type { ApiSuccessResponse } from "@/shared/api";
import { api } from "@/lib/api";

export type SettingRow = { key: string; category: string; value: Record<string, unknown>; updatedAt: string };
export type FlagRow = { key: string; enabled: boolean; description: string; rolloutScope: string; updatedAt: string };

export const platformSettingsService = {
  async getSettings(signal?: AbortSignal): Promise<SettingRow[]> {
    const res = await api.get<ApiSuccessResponse<SettingRow[]>>("/platform/settings", { signal });
    return res.data.data;
  },

  async listFeatureFlags(signal?: AbortSignal): Promise<FlagRow[]> {
    const res = await api.get<ApiSuccessResponse<FlagRow[]>>("/platform/feature-flags", { signal });
    return res.data.data;
  },

  async updateFeatureFlag(input: { key: string; enabled: boolean; description?: string }): Promise<void> {
    await api.patch(
      `/platform/feature-flags/${input.key}`,
      { enabled: input.enabled, ...(input.description ? { description: input.description } : {}) },
      { headers: { "Idempotency-Key": crypto.randomUUID() } }
    );
  },

  async updateSettingsCategory(input: { category: string; key: string; val: string }): Promise<void> {
    await api.patch(
      `/platform/settings/${input.category}`,
      { key: input.key, value: { value: input.val } },
      { headers: { "Idempotency-Key": crypto.randomUUID() } }
    );
  },
};
