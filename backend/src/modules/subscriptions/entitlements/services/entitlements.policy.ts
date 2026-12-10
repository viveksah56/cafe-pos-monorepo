import { daysAfter } from "../../services/subscriptions.status.js";

export type Window = {
  status: string;
  trialEndsAt: Date | null;
  periodEnd: Date | null;
  graceEndsAt: Date | null;
  graceDays: number;
  cancelling: boolean;
};

export type Access = "legacy" | "unrestricted" | "operational" | "grace" | "required" | "expired" | "suspended" | "invalid";

export function accessAt(term: Window, now: Date): Access {
  switch (term.status) {
    case "pending": return "required";
    case "suspended": return "suspended";
    case "cancelled":
    case "expired": return "expired";
    case "trialing": return term.trialEndsAt ? now < term.trialEndsAt ? "operational" : "expired" : "invalid";
    case "active": {
      if (!term.periodEnd) return "invalid";
      if (now < term.periodEnd) return "operational";
      return !term.cancelling && now < daysAfter(term.periodEnd, term.graceDays) ? "grace" : "expired";
    }
    case "past_due": return term.graceEndsAt ? now < term.graceEndsAt ? "grace" : "expired" : "invalid";
    default: return "invalid";
  }
}

export function quotaUsage(used: number, maximum: number | null, canOperate: boolean, configured = true) {
  return {
    used, maximum, unlimited: configured && maximum === null, configured,
    remaining: maximum === null ? null : Math.max(0, maximum - used),
    overLimit: maximum !== null && used > maximum,
    excess: maximum === null ? 0 : Math.max(0, used - maximum),
    canCreate: configured && canOperate && (maximum === null || used < maximum),
  };
}
