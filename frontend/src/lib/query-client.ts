import { ApiError } from "./api-error.ts";
import { QueryClient } from "@tanstack/react-query";

const NON_RETRYABLE_STATUSES = new Set([400, 401, 403, 404, 409, 422, 429]);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (error instanceof ApiError && (error.code === "INVALID_API_RESPONSE" || NON_RETRYABLE_STATUSES.has(error.httpStatus ?? 0))) {
          return false;
        }
        return failureCount < 1;
      },
    },
    mutations: {
      retry: false,
    },
  },
});

export const staffSessionKey = ["staff-session"] as const;

export function clearStaffQueries(client: QueryClient) {
  const privateQuery = { predicate: ({ queryKey }: { queryKey: readonly unknown[] }) =>
    ![staffSessionKey[0], "service-readiness", "guest-menu", "guest-tracking"].includes(String(queryKey[0])) };
  void client.cancelQueries(privateQuery);
  client.removeQueries(privateQuery);
}
