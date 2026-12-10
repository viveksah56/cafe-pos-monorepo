import { useMutation,useQuery,useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import type { Session } from "@/features/auth/types/session.types";
import { counterService,type CounterMethod } from "@/features/pos/api/counter.api";

export function counterKey(session: Session, outlet: string) {
  return ["counter", session.businessSlug, session.userSlug, outlet] as const;
}

export function useCounterQuery<T>(
  session: Session, outlet: string, endpoint: string, enabled = true, refetchInterval?: number,
) {
  return useQuery({
    queryKey: [...counterKey(session, outlet), endpoint],
    queryFn: ({ signal }) => counterService.query<T>(outlet, endpoint, signal),
    enabled, refetchInterval,
  });
}

const affectedReads: Record<string, readonly string[]> = {
  "/counter/sales": ["/counter/registers", "/counter/drawers", "/counter/daybook", "/counter/receipts", "receipts", "/counter/holds", "/prep", "/inventory", "/reports"],
  "/counter/menu": ["/counter/menu"],
  "/counter/holds": ["/counter/holds"],
  "/counter/registers": ["/counter/registers", "/counter/drawers"],
  "/counter/drawers": ["/counter/drawers", "/counter/daybook", "/counter/registers", "/reports"],
  "/counter/receipts": ["/counter/receipts", "receipts", "/counter/registers", "/counter/drawers", "/counter/daybook", "/reports"],
  "/prep": ["/prep", "/fulfillment", "/floor"],
  "/floor": ["/floor", "/prep", "/inventory", "/billing", "bills", "receipts", "/counter", "/reports"],
  "/inventory": ["/inventory", "/purchasing"],
  "/purchasing": ["/inventory", "/purchasing"],
  "/equipment": ["/equipment", "/prep/stations", "/counter/registers"],
  "/devices": ["/equipment/devices"],
  "/fulfillment": ["/fulfillment", "/counter/holds", "/prep", "/inventory"],
  "/billing/gateways": ["/billing/gateways", "/billing/methods"],
  "/billing/fiscal": ["fiscal", "/billing/fiscal"],
  "/billing/settlements": ["/billing/settlements"],
  "/payments/reviews": ["/payments/reviews", "/billing", "bills", "/reports"],
  "/billing": ["/billing", "/payments/reviews", "bills", "receipts", "/counter", "/floor", "/prep", "/inventory", "/fulfillment", "/reports", "fiscal"],
};

type Operation = { endpoint: string; body: unknown; method?: CounterMethod; key?: string };

export function useCounterCommand<T>(session: Session, outlet: string) {
  const cache = useQueryClient();
  const previous = useRef<{ fingerprint: string; key: string } | null>(null);
  return useMutation({
    mutationFn: async ({ endpoint, body, method = "post", key }: Operation) => {
      const fingerprint = JSON.stringify([method, endpoint, body]);
      if (previous.current?.fingerprint !== fingerprint) {
        previous.current = { fingerprint, key: key ?? crypto.randomUUID() };
      }
      return counterService.command<T>({
        outlet,
        endpoint,
        body,
        method,
        csrfToken: session.csrfToken,
        idempotencyKey: key ?? previous.current.key,
      });
    },
    onError: (_, { endpoint }) => {
      if (endpoint.endsWith("/verify")) void cache.invalidateQueries({ queryKey: counterKey(session, outlet) });
    },
    onSuccess: (_, { endpoint }) => {
      previous.current = null;
      const route = Object.keys(affectedReads).find((prefix) => endpoint === prefix || endpoint.startsWith(prefix + "/"));
      const reads = route ? affectedReads[route] : undefined;
      const key = counterKey(session, outlet);
      void cache.invalidateQueries({
        queryKey: key,
        predicate: ({ queryKey }) => !reads || reads.some((prefix) => String(queryKey[key.length]).startsWith(prefix)),
      });

      const involvesOperations = !route || !["/counter/menu", "/counter/holds", "/devices"].includes(route);
      if (involvesOperations) {
        void cache.invalidateQueries({ queryKey: ["dashboard-summary", session.businessSlug, session.userSlug] });
        void cache.invalidateQueries({ queryKey: ["outlets", session.businessSlug, session.userSlug, "directory"] });
      }
      if (reads?.some((part) => part === "/reports" || part === "/billing/settlements")) {
        void cache.invalidateQueries({ queryKey: ["outlet-summary", session.businessSlug, session.userSlug] });
      }
    },
  });
}
