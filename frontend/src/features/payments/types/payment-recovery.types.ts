export const paymentStatusLabels = {
  created: "Reserved",
  initiating: "Opening checkout",
  pending: "Pending verification",
  requires_review: "Under review",
  verified_success: "Verified payment",
  verified_failed: "Closed without payment",
} as const;

export type PaymentStatus = keyof typeof paymentStatusLabels;

export const paymentReviewGuidance = "The amount remains reserved. Check the original payment status or contact an authorized operator before collecting it again.";

export type PaymentReview = {
  slug: string;
  billSlug: string;
  provider: "esewa" | "khalti";
  amountMinor: number;
  currency: string | null;
  paymentStatus: PaymentStatus;
  reviewReason: string | null;
  providerReference: string | null;
  verifiedReference: string | null;
  createdAt: string;
  lastVerifiedAt: string | null;
  version: number;
  canVerify: boolean;
  canReleaseUnissued: boolean;
};

export type PaymentReviewDetails = PaymentReview & {
  history: {
    slug: string;
    action: string;
    at: string;
    actorSlug: string | null;
    details: { reason?: string; caseReference?: string; state?: string; evidence?: string };
  }[];
};

export function canOpenPaymentCheckout(status: PaymentStatus | undefined) {
  return status === undefined || status === "created" || status === "pending";
}

export function readableReviewCode(value: string) {
  return value.replace(/^payment\./, "").toLowerCase().replaceAll("_", " ").replace(/^./, letter => letter.toUpperCase());
}
