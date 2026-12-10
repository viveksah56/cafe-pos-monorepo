export const PlanType = {
  FREE: "free",
  STANDARD: "standard",
  ENTERPRISE: "enterprise",
  CUSTOM: "custom",
} as const;
export type PlanTypeValue = typeof PlanType[keyof typeof PlanType];

export const PlanStatus = {
  DRAFT: "draft",
  PUBLISHED: "published",
  ARCHIVED: "archived",
} as const;
export type PlanStatusValue = typeof PlanStatus[keyof typeof PlanStatus];

export const PlanVisibility = {
  PUBLIC: "public",
  PRIVATE: "private",
} as const;
export type PlanVisibilityValue = typeof PlanVisibility[keyof typeof PlanVisibility];

export const SupportLevel = {
  COMMUNITY: "community",
  STANDARD: "standard",
  PRIORITY: "priority",
  DEDICATED: "dedicated",
} as const;
export type SupportLevelValue = typeof SupportLevel[keyof typeof SupportLevel];

export const BillingInterval = {
  MONTHLY: "monthly",
  QUARTERLY: "quarterly",
  YEARLY: "yearly",
} as const;
export type BillingIntervalValue = typeof BillingInterval[keyof typeof BillingInterval];
