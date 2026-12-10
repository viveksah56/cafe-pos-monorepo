import { api } from "@/lib/api";

export const devicesService = {
  async revokeDevice(outlet: string, deviceSlug: string, csrfToken: string): Promise<void> {
    await api.delete(`/outlets/${encodeURIComponent(outlet)}/devices/${encodeURIComponent(deviceSlug)}`, {
      headers: { "X-CSRF-Token": csrfToken },
    });
  },
};
