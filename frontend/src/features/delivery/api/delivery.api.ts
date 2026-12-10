import type { ApiSuccessResponse } from "@/shared/api";
import { api } from "@/lib/api";

export type Courier = {
  slug: string;
  name: string;
  phone: string;
  vehicleType: string;
  available: boolean;
};

export type Delivery = {
  slug: string;
  orderSlug: string;
  courierSlug: string | null;
  deliveryAddress: string;
  deliveryFeePaisa?: number;
  codCollectiblePaisa: number;
  codCollectedPaisa: number;
  codRemitted: boolean;
  status: string;
  proofNote?: string | null;
};

export const deliveryService = {
  async listCouriers(outletSlug: string, signal?: AbortSignal): Promise<Courier[]> {
    const res = await api.get<ApiSuccessResponse<Courier[]>>(`/outlets/${outletSlug}/couriers`, { signal });
    return res.data.data;
  },

  async createCourier(
    outletSlug: string,
    input: { name: string; phone: string; vehicleType: string }
  ): Promise<Courier> {
    const res = await api.post<ApiSuccessResponse<Courier>>(`/outlets/${outletSlug}/couriers`, input);
    return res.data.data;
  },

  async listDeliveries(outletSlug: string, signal?: AbortSignal): Promise<Delivery[]> {
    const res = await api.get<ApiSuccessResponse<Delivery[]>>(`/outlets/${outletSlug}/deliveries`, { signal });
    return res.data.data;
  },

  async createDelivery(
    outletSlug: string,
    input: {
      orderSlug: string;
      deliveryAddress: string;
      instructions?: string;
      deliveryFeePaisa?: number;
      codCollectiblePaisa?: number;
    }
  ): Promise<Delivery> {
    const res = await api.post<ApiSuccessResponse<Delivery>>(`/outlets/${outletSlug}/deliveries`, input);
    return res.data.data;
  },

  async assignCourier(
    outletSlug: string,
    deliverySlug: string,
    courierSlug: string
  ): Promise<{ slug: string; status: string; courierSlug: string }> {
    const res = await api.post<ApiSuccessResponse<{ slug: string; status: string; courierSlug: string }>>(
      `/outlets/${outletSlug}/deliveries/${deliverySlug}/assign`,
      { courierSlug }
    );
    return res.data.data;
  },

  async transitionDeliveryStatus(
    outletSlug: string,
    deliverySlug: string,
    input: { status: string; proofNote?: string; codCollectedPaisa?: number; codRemitted?: boolean }
  ): Promise<{ slug: string; status: string }> {
    const res = await api.post<ApiSuccessResponse<{ slug: string; status: string }>>(
      `/outlets/${outletSlug}/deliveries/${deliverySlug}/status`,
      input
    );
    return res.data.data;
  },
};
