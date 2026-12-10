import { useRef } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "@/features/auth/types/session.types";
import { subscriptionsService, publicPlanPath } from "../api/subscriptions.api";
import type { SubscriptionPlan } from "../types/subscription.types";

function scope(session?: Session) {
  return session ? ["subscriptions", session.businessSlug, session.userSlug] : ["subscription-public"];
}

export function useSubscriptionPage<T>(path: string, session?: Session) {
  return useInfiniteQuery({
    queryKey: [...scope(session), path],
    queryFn: ({ pageParam, signal }) => subscriptionsService.page<T>(path, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: result => result.next,
  });
}

export function usePublicPlans() {
  return useSubscriptionPage<SubscriptionPlan>(publicPlanPath);
}

export function useSubscriptionRead<T>(path: string, session: Session, enabled = true) {
  return useQuery({ queryKey: [...scope(session), path], queryFn: ({ signal }) => subscriptionsService.read<T>(path, signal), enabled });
}

type Action = { path: string; body: unknown; method?: "post" | "patch" };
export function useSubscriptionAction<T>(session: Session) {
  const cache = useQueryClient();
  const previous = useRef<{ fingerprint: string; key: string } | null>(null);
  return useMutation({
    mutationFn: ({ path, body, method = "post" }: Action) => {
      const fingerprint = JSON.stringify([path, body, method]);
      if (previous.current?.fingerprint !== fingerprint) previous.current = { fingerprint, key: crypto.randomUUID() };
      return subscriptionsService.write<T>(session, path, body, method, previous.current.key);
    },
    onSuccess: () => {
      previous.current = null;
      void cache.invalidateQueries({ queryKey: scope(session) });
      if (session.permissions.includes("platform.manage")) void cache.invalidateQueries({ queryKey: scope() });
    },
  });
}
