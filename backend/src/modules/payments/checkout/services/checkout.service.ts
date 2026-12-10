import type { billing_tenders } from "@/prisma/generated/client";
import { prisma } from "@/infrastructure/database/client";
import { serializableTransaction } from "@/infrastructure/database/transactions";
import { AppError } from "@/error/app.error";
import { KHALTI_MIN_AMOUNT_PAISA } from "@/modules/payments/services/payments.constants";
import { PaymentError } from "@/modules/payments/services/payment.errors";
import { getGatewayAdapter } from "@/modules/payments/gateways/gateway.registry";
import type { GatewayConfig, GatewayCheckoutPayload } from "@/modules/payments/gateways/gateway.types";
import { flagReview, recordReviewEvent, type ReviewContext } from "@/modules/payments/recovery/repositories/recovery.repository";
import { reviewReason } from "@/modules/payments/recovery/types/recovery.types";

export async function createGatewayCheckout(
  tender: billing_tenders, config: GatewayConfig, context: ReviewContext,
): Promise<GatewayCheckoutPayload> {
  const adapter = getGatewayAdapter(config.provider);
  const reason = reviewReason(tender);
  if (reason) {
    if (!tender.review_reason && (reason === "CHECKOUT_EXPIRED" || reason === "INITIATION_INTERRUPTED")) {
      await flagReview(tender, context, reason);
    }
    throw new PaymentError(reason === "CHECKOUT_EXPIRED" ? "CHECKOUT_EXPIRED" : "CHECKOUT_REVIEW_REQUIRED");
  }
  if (tender.checkout_state === "ready") {
    if (config.provider === "esewa") {
      const payload = await adapter.createCheckoutPayload(tender, config);
      return { ...payload, expiresAt: tender.checkout_expires_at?.toISOString() };
    }
    const reference = tender.checkout_reference ?? tender.reference;
    if (tender.checkout_url && reference) {
      return {
        kind: "redirect", url: tender.checkout_url, reference,
        ...(tender.checkout_expires_at ? { expiresAt: tender.checkout_expires_at.toISOString() } : {}),
      };
    }
    await flagReview(tender, context, "MISSING_PROVIDER_REFERENCE");
    throw new PaymentError("CHECKOUT_REVIEW_REQUIRED");
  }

  if (config.provider === "khalti" && tender.amount_paisa < KHALTI_MIN_AMOUNT_PAISA) {
    throw new PaymentError("KHALTI_AMOUNT_TOO_LOW");
  }
  const checkoutState = config.provider === "esewa" ? "ready" : "initiating";
  const now = new Date();
  const expiresAt = config.provider === "esewa" ? new Date(now.getTime() + 600_000) : null;
  const claimed = await serializableTransaction(async db => {
    const updated = await db.billing_tenders.updateMany({
      where: {
        slug: tender.slug, outlet_slug: tender.outlet_slug, status: "pending",
        checkout_state: null, reference: null, review_reason: null,
        outlets: { business_slug: context.actor.businessSlug },
      },
      data: {
        checkout_state: checkoutState, checkout_started_at: now, checkout_expires_at: expiresAt, recovery_version: { increment: 1 },
      },
    });
    if (!updated.count) return false;
    await recordReviewEvent(db, context, tender.outlet_slug, tender.slug, "payment.checkout_started", { state: checkoutState });
    return true;
  });
  if (!claimed) {
    await serializableTransaction(db => recordReviewEvent(
      db, context, tender.outlet_slug, tender.slug, "payment.duplicate_prevented", { reason: "CHECKOUT_ALREADY_CLAIMED" },
    ));
    throw new PaymentError("CHECKOUT_REVIEW_REQUIRED");
  }

  if (expiresAt) {
    const payload = await adapter.createCheckoutPayload(tender, config);
    return { ...payload, expiresAt: expiresAt.toISOString() };
  }
  try {
    const payload = await adapter.createCheckoutPayload(tender, config);
    if (payload.kind !== "redirect" || !payload.reference) throw new PaymentError("INVALID_CHECKOUT");
    const saved = await prisma.billing_tenders.updateMany({
      where: { slug: tender.slug, outlet_slug: tender.outlet_slug, status: "pending", checkout_state: "initiating" },
      data: {
        checkout_state: "ready", checkout_url: payload.url, reference: payload.reference,
        checkout_reference: payload.reference, checkout_expires_at: payload.expiresAt ? new Date(payload.expiresAt) : null,
        recovery_version: { increment: 1 },
      },
    });
    if (saved.count !== 1) throw new PaymentError("CHECKOUT_REVIEW_REQUIRED");
    return payload;
  } catch (error) {
    await flagReview({ ...tender, checkout_state: "initiating" }, context,
      error instanceof AppError && error.code === "PAYMENT_PROVIDER_TIMEOUT" ? "PROVIDER_TIMEOUT" : "INITIATION_UNKNOWN");
    throw error;
  }
}
