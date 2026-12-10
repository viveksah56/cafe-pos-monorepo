import type { ApiSuccessResponse } from "@/shared/api";
import { api } from "@/lib/api";

export type BusinessRow = {
  slug: string;
  name: string;
  tagline: string | null;
  supportEmail: string | null;
  status: "active" | "suspended";
  createdAt: string;
  outletCount: number;
  userCount: number;
  subscription: {
    slug: string;
    status: string;
    planName: string;
    interval: string;
    amountMinor: number;
  } | null;
};

export type BusinessDetail = {
  slug: string;
  name: string;
  supportEmail: string | null;
  status: string;
  createdAt: string;
  outlets: { slug: string; name: string; currency: string; status: string; registerCount: number; deviceCount: number }[];
  users: { slug: string; email: string; name: string; roleSlug: string; active: boolean; mfaEnabled: boolean }[];
  subscription: {
    slug: string;
    status: string;
    planName: string;
    version: number;
    interval: string;
    amountMinor: number;
    invoices: { slug: string; invoiceNumber: string; status: string; totalMinor: number; paidAt: string | null }[];
  } | null;
};

export const platformBusinessesService = {
  async listBusinesses(params: { search?: string; status?: string }, signal?: AbortSignal): Promise<BusinessRow[]> {
    const res = await api.get<ApiSuccessResponse<BusinessRow[]>>("/platform/businesses", {
      params: {
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
        ...(params.status ? { status: params.status } : {}),
      },
      signal,
    });
    return res.data.data;
  },

  async getBusiness(businessSlug: string, signal?: AbortSignal): Promise<BusinessDetail> {
    const res = await api.get<ApiSuccessResponse<BusinessDetail>>(`/platform/businesses/${businessSlug}`, { signal });
    return res.data.data;
  },
};
