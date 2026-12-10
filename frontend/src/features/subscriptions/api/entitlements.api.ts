import { api } from "@/lib/api";
import { apiErrorCode } from "@/lib/api-error";
import { queryClient } from "@/lib/query-client";
import { subscriptionAccountPath, subscriptionsService } from "./subscriptions.api";
import { isEntitlementCode, type Entitlements } from "../types/entitlements.types";

export const entitlementQueryRoot = ["subscription-entitlements"] as const;

export function fetchEntitlements(businessSlug: string, signal?: AbortSignal) {
  return subscriptionsService.read<Entitlements>(subscriptionAccountPath(businessSlug) + "/entitlements", signal);
}

function refresh() {
  void queryClient.invalidateQueries({ queryKey: entitlementQueryRoot });
}

api.interceptors.response.use(response => {
  const path = response.config.url ?? "";
  const method = response.config.method;
  if (method && ["post", "put", "patch", "delete"].includes(method) &&
    /^(?:\/businesses\/[^/]+\/subscription\/|\/platform\/subscriptions\/|\/staff\/(?:invitations|memberships)(?:\/|$)|\/outlets(?:$|\/[^/]+\/(?:device-enrollments|devices|equipment\/registers)))/.test(path)) refresh();
  return response;
}, (error: unknown) => {
  if (isEntitlementCode(apiErrorCode(error))) refresh();
  return Promise.reject(error);
});
