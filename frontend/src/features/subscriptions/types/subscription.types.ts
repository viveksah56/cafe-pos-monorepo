export const subscriptionStatuses = ["pending", "trialing", "active", "past_due", "expired", "cancelled", "suspended"] as const;
export type SubscriptionStatus = typeof subscriptionStatuses[number];
export type Interval = "monthly" | "quarterly" | "yearly";
export type PlanType = "free" | "standard" | "enterprise" | "custom";
export type PlanStatus = "draft" | "published" | "archived";
export type PlanVisibility = "public" | "private";
export type SupportLevel = "community" | "standard" | "priority" | "dedicated";

export type Price = { slug: string; currency: "NPR"; amountMinor: number; interval: Interval };

export type PlanVersion = {
  slug: string;
  version: number;
  effectiveFrom: string;
  trialDays: number;
  graceDays: number;
  isPublished?: boolean;
  notes?: string | null;
  prices: Price[];
  features: { key: string; enabled: boolean; limit: number | null }[];
  limits?: { key: string; quota: number | null; enforced: boolean }[];
};

export type SubscriptionPlan = {
  slug: string;
  name: string;
  description: string;
  active: boolean;
  planType?: PlanType;
  status?: PlanStatus;
  visibility?: PlanVisibility;
  isRecommended?: boolean;
  displayOrder?: number;
  badgeLabel?: string | null;
  iconName?: string | null;
  accentColor?: string | null;
  supportLevel?: SupportLevel;
  isQuoteBased?: boolean;
  subscribedCount?: number;
  versions: PlanVersion[];
};

export type FeatureDefinition = {
  key: string;
  category: string;
  displayName: string;
  description: string;
  availabilityStatus: "enforced" | "marketing_only" | "planned";
  isMandatory: boolean;
  displayOrder: number;
};

export type LimitDefinition = {
  key: string;
  displayName: string;
  description: string;
  enforced: boolean;
  unit: string;
};

export type FeatureRegistryPayload = {
  categories: string[];
  features: FeatureDefinition[];
  limits: LimitDefinition[];
};

export type CustomPlanRequest = {
  slug: string;
  businessSlug: string;
  businessName?: string;
  requestedBy: string;
  contactEmail: string | null;
  requestedOutlets: number | null;
  requestedStaff: number | null;
  requestedFeatures: string[];
  notes: string;
  status: string;
  quotedPlanSlug: string | null;
  quotedPriceMinor: number | null;
  quotedInterval: string | null;
  quoteExpiresAt: string | null;
  adminNotes: string | null;
  reviewedAt: string | null;
  createdAt: string;
};

export type CustomPlanOffer = {
  slug: string;
  planSlug: string;
  businessSlug: string;
  status: string;
  expiresAt: string | null;
  acceptedAt: string | null;
  notes: string | null;
  createdAt: string;
  plan: SubscriptionPlan;
};

export type Subscription = {
  slug: string; businessSlug: string; subscriptionStatus: SubscriptionStatus;
  price: Price & { planSlug: string; planName: string; version: number };
  nextPrice: Subscription["price"] | null;
  trialUsed: boolean; trialEndsAt: string | null;
  currentPeriodStart: string | null; currentPeriodEnd: string | null; graceEndsAt: string | null;
  cancelAtPeriodEnd: boolean;
};
export type SubscriptionAccount = { subscription: Subscription | null; invoicePolicyAvailable: boolean; checkoutAvailable: boolean };
export type SubscriptionInvoice = {
  slug: string; invoiceNumber: string; status: "open" | "paid" | "void"; currency: "NPR";
  subtotalMinor: number; taxMinor: number; totalMinor: number; dueAt: string | null; paidAt: string | null; receiptNumber: string | null;
};
export type SubscriptionPayment = {
  slug: string; invoiceSlug: string; provider: string; status: string; amountMinor: number; providerReference: string | null; reviewReason: string | null;
};
export type SubscriptionEvent = { slug: string; event: string; status: SubscriptionStatus; createdAt: string };
export type SubscriptionRevenue = { currency: "NPR"; grossMinor: string; taxMinor: string; paidInvoices: string };

export const statusLabel = (status: string) => status.replaceAll("_", " ");
export const displayDate = (value: string | null) => value ? new Date(value).toLocaleDateString() : "—";

export function subscriptionActions(state: SubscriptionStatus | undefined) {
  return {
    canSelect: !state || ["pending", "expired", "cancelled"].includes(state),
    canBuy: !state || ["pending", "trialing", "expired", "cancelled"].includes(state),
    canChange: state === "active" || state === "trialing",
    canRenew: state === "past_due" || state === "active",
    canCancel: state !== undefined && ["pending", "trialing", "active", "past_due"].includes(state),
  };
}

export function formatPlatformMinor(value: string | number) {
  const minor = BigInt(value);
  return `NPR ${new Intl.NumberFormat("en-NP").format(minor / 100n)}.${String(minor % 100n).padStart(2, "0")}`;
}

export function calculateAnnualSavingsPercent(monthlyMinor?: number, yearlyMinor?: number): number | null {
  if (!monthlyMinor || !yearlyMinor || monthlyMinor <= 0) return null;
  const fullYear = monthlyMinor * 12;
  if (yearlyMinor >= fullYear) return null;
  return Math.round(((fullYear - yearlyMinor) / fullYear) * 100);
}
