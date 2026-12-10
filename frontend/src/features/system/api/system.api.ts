import { api } from "@/lib/api";

export const systemService = {
  getReadiness(signal?: AbortSignal) {
    return api.get("/health/ready", { signal });
  },
};
