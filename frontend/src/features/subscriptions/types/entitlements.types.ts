export const planLimitLabels = {
  max_outlets: "Outlets", max_staff: "Active staff", max_registers: "Registers", max_devices: "Devices",
} as const;
export type PlanLimit = keyof typeof planLimitLabels;
export type Usage = {
  used: number; maximum: number | null; remaining: number | null; unlimited: boolean;
  configured: boolean; overLimit: boolean; excess: number; canCreate: boolean;
};
export type Entitlements = {
  access: "legacy" | "unrestricted" | "operational" | "grace" | "required" | "expired" | "suspended" | "invalid";
  managed: boolean;
  subscriptionStatus: string | null;
  plan: { slug: string; version: number } | null;
  features: Record<string, boolean>;
  limits: Partial<Record<PlanLimit, Usage>>;
};

export const accessMessages: Partial<Record<Entitlements["access"], string>> = {
  grace: "Your subscription is in its grace period. Review renewal to continue commercial operations.",
  required: "Activate a subscription or trial to start new commercial operations.",
  expired: "Your subscription has ended. Account access and authorized recovery remain available.",
  suspended: "Subscription operations are suspended. Contact the platform operator.",
  invalid: "The platform operator needs to review your plan configuration.",
};

export function planAllows(entitlements: Entitlements | undefined, feature: string) {
  return entitlements?.features[feature] !== false;
}

export function limitMessage(usage: Usage | undefined, label: string) {
  if (!usage) return "";
  if (!usage.configured) return `${label} limit needs configuration.`;
  if (usage.overLimit) return `${usage.excess} over the ${label.toLowerCase()} limit.`;
  if (usage.maximum !== null && usage.remaining === 0) return `${label} limit reached.`;
  return !usage.canCreate ? "Subscription access is restricted." : "";
}

export function isEntitlementCode(code: string | undefined) {
  return !!code && (/^PLAN_(OUTLET|STAFF|REGISTER|DEVICE)_LIMIT_REACHED$/.test(code) ||
    ["ENTITLEMENT_CONFIGURATION_INVALID", "FEATURE_NOT_AVAILABLE", "SUBSCRIPTION_REQUIRED", "SUBSCRIPTION_EXPIRED",
      "SUBSCRIPTION_SUSPENDED", "PLAN_DOWNGRADE_CONFLICT"].includes(code));
}
