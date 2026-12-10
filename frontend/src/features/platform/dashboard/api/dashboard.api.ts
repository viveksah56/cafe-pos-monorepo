import type { ApiSuccessResponse } from "@/shared/api";
import { api } from "@/lib/api";

export type PlatformDashboardPayload = {
  metrics: {
    totalBusinesses: number;
    activeBusinesses: number;
    suspendedBusinesses: number;
    newBusinessesThisMonth: number;
    totalOutlets: number;
    activeSubscriptions: number;
    trialingSubscriptions: number;
    pastDueSubscriptions: number;
    cancelledSubscriptions: number;
    expiringSoon: number;
    mrrMinor: number;
    arrMinor: number;
    collectedRevenueMinor: number;
    paidInvoicesCount: number;
    outstandingInvoicesMinor: number;
    outstandingInvoicesCount: number;
    pendingCustomRequests: number;
    churnRatePct: number | null;
    trialConversionPct: number | null;
    deniedSecurityEvents: number;
  };
  charts: {
    planDistribution: { planSlug: string; planName: string; count: number; mrrMinor: number }[];
  };
  generatedAt: string;
};

export const platformDashboardService = {
  async getDashboard(signal?: AbortSignal): Promise<PlatformDashboardPayload> {
    const res = await api.get<ApiSuccessResponse<PlatformDashboardPayload>>("/dashboards/platform", { signal });
    return res.data.data;
  },
};
