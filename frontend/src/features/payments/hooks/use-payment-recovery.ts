import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { Session } from "@/features/auth/types/session.types";
import { counterKey } from "@/features/pos/hooks/use-counter";
import { attemptEndpoint, paymentRecoveryService, reviewEndpoint } from "../api/payment-recovery.api";

export function usePaymentReviewQueue(session: Session, outlet: string) {
  return useInfiniteQuery({
    queryKey: [...counterKey(session, outlet), reviewEndpoint],
    queryFn: ({ pageParam, signal }) => paymentRecoveryService.list(outlet, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: page => page.nextCursor,
  });
}

export function usePaymentReview(session: Session, outlet: string, tender: string | undefined) {
  return useQuery({
    queryKey: [...counterKey(session, outlet), attemptEndpoint(tender ?? "")],
    queryFn: ({ signal }) => paymentRecoveryService.details(outlet, tender!, signal),
    enabled: Boolean(tender),
  });
}
