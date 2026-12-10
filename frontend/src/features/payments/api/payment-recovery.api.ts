import { api } from "@/lib/api";
import { counterService } from "@/features/pos/api/counter.api";
import type { ApiSuccessResponse } from "@/shared/api";
import type { PaymentReview, PaymentReviewDetails } from "../types/payment-recovery.types";

export const reviewEndpoint = "/payments/reviews";
export const attemptEndpoint = (slug: string) => reviewEndpoint + "/" + encodeURIComponent(slug);

export const paymentRecoveryService = {
  async list(outlet: string, cursor?: string, signal?: AbortSignal) {
    const response = await api.get<ApiSuccessResponse<PaymentReview[]>>(
      `/outlets/${encodeURIComponent(outlet)}${reviewEndpoint}`,
      { signal, params: { cursor, limit: 30 } },
    );
    const page = response.data.meta.pagination;
    return { rows: response.data.data, nextCursor: page && "nextCursor" in page ? page.nextCursor ?? undefined : undefined };
  },
  details(outlet: string, tender: string, signal?: AbortSignal) {
    return counterService.query<PaymentReviewDetails>(outlet, attemptEndpoint(tender), signal);
  },
};
