import { Problem } from "@/error/app.error";

export const subscriptionStatuses = ["pending", "trialing", "active", "past_due", "expired", "cancelled", "suspended"] as const;
export type SubscriptionStatus = typeof subscriptionStatuses[number];

const transitions: Record<SubscriptionStatus, readonly SubscriptionStatus[]> = {
  pending: ["trialing", "active", "cancelled", "suspended"],
  trialing: ["active", "expired", "cancelled", "suspended"],
  active: ["past_due", "cancelled", "expired", "suspended"],
  past_due: ["active", "expired", "cancelled", "suspended"],
  expired: ["pending", "active", "suspended"],
  cancelled: ["pending", "suspended"],
  suspended: ["pending", "trialing", "active", "past_due", "expired", "cancelled"],
};

export function requireTransition(previous: string, next: SubscriptionStatus) {
  if (previous !== next && !transitions[previous as SubscriptionStatus]?.includes(next)) {
    throw new Problem(409, "INVALID_SUBSCRIPTION_TRANSITION", "This action is unavailable in the current subscription status.");
  }
}

export const daysAfter = (date: Date, days: number) => new Date(date.getTime() + days * 86_400_000);

export function periodEnd(start: Date, interval: string, anchorDay = start.getUTCDate()) {
  if (interval !== "monthly" && interval !== "quarterly" && interval !== "yearly") {
    throw new Error("Invalid subscription billing interval");
  }
  const result = new Date(start);
  result.setUTCDate(1);
  const months = interval === "yearly" ? 12 : interval === "quarterly" ? 3 : 1;
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(result);
  lastDay.setUTCMonth(lastDay.getUTCMonth() + 1, 0);
  result.setUTCDate(Math.min(anchorDay, lastDay.getUTCDate()));
  return result;
}
