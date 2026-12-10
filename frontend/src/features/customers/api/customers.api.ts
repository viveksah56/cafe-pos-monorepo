import type { ApiSuccessResponse } from "@/shared/api";
import { api } from "@/lib/api";

export type CustomerRow = {
  slug: string;
  name: string;
  phone: string | null;
  email: string | null;
  marketingOptIn: boolean;
};

export type LoyaltyProgram = {
  slug: string;
  name: string;
  version: number;
  earnPoints: number;
  earnPerAmountPaisa: number;
  redeemPoints: number;
  rewardAmountPaisa: number;
  enabled: boolean;
};

export type CustomerLoyaltySummary = {
  pointsBalance: number;
  ledger: {
    slug: string;
    eventType: string;
    pointsDelta: number;
    createdAt: string;
  }[];
};

export const customersService = {
  async listCustomers(search?: string, signal?: AbortSignal): Promise<CustomerRow[]> {
    const res = await api.get<ApiSuccessResponse<CustomerRow[]>>("/customers", {
      params: search ? { q: search } : undefined,
      signal,
    });
    return res.data.data;
  },

  async createCustomer(input: { name: string; phone?: string }): Promise<CustomerRow> {
    const res = await api.post<ApiSuccessResponse<CustomerRow>>("/customers", input);
    return res.data.data;
  },

  async listLoyaltyPrograms(signal?: AbortSignal): Promise<LoyaltyProgram[]> {
    const res = await api.get<ApiSuccessResponse<LoyaltyProgram[]>>("/loyalty/programs", { signal });
    return res.data.data;
  },

  async createLoyaltyProgram(input: {
    name: string;
    earnPoints: number;
    earnPerAmountPaisa: number;
    redeemPoints: number;
    rewardAmountPaisa: number;
    enabled: boolean;
  }): Promise<LoyaltyProgram> {
    const res = await api.post<ApiSuccessResponse<LoyaltyProgram>>("/loyalty/programs", input);
    return res.data.data;
  },

  async getCustomerLoyalty(customerSlug: string, signal?: AbortSignal): Promise<CustomerLoyaltySummary> {
    const res = await api.get<ApiSuccessResponse<CustomerLoyaltySummary>>(
      `/loyalty/customers/${customerSlug}`,
      { signal }
    );
    return res.data.data;
  },

  async awardLoyaltyPoints(
    outletSlug: string,
    input: { customerSlug: string; billSlug: string; eligibleAmountPaisa: number }
  ): Promise<{ pointsAwarded: number; pointsBalance: number }> {
    const res = await api.post<ApiSuccessResponse<{ pointsAwarded: number; pointsBalance: number }>>(
      `/outlets/${outletSlug}/loyalty/earn`,
      input
    );
    return res.data.data;
  },
};
