import { paymentResponseCodes } from "@/modules/payments/services/payments.constants";
import { respond } from "@/shared/http/api-response";
import type { Request, Response } from "express";
import { findTender } from "@/modules/payments/tenders/repositories/tenders.repository";
import { ensureOutletCanCharge } from "@/modules/outlets/repositories/outlet-context.repository";
import { prisma } from "@/infrastructure/database/client";
import { Problem } from "@/error/index";
import { requireOrigin } from "@/modules/access-control/services/auth-policy";
import { verifyCsrf } from "@/modules/auth/services/session.service";
import { createCheckoutLink } from "@/modules/payments/checkout/services/checkout-link";
import { createGatewayCheckout } from "@/modules/payments/checkout/services/checkout.service";
import { assertAttemptGatewayConfig } from "@/modules/payments/gateways/gateway.registry";
import { isGatewayProvider } from "@/modules/payments/gateways/gateway.types";
import { outletParam, outletRead } from "@/modules/outlets/services/outlet-policy";

class CheckoutController {
  async getCheckout(req: Request, res: Response) {
    const { actor, outletSlug } = await outletRead(req, "payment.create");
    const tender = await findTender(prisma, outletSlug, outletParam(req, "tenderSlug"));
    if (!tender || tender.status !== "pending" || !isGatewayProvider(tender.method)) {
      throw new Problem(404, "TENDER_NOT_FOUND", "Pending gateway tender not found.");
    }
    if (tender.method !== "esewa" && req.method !== "POST") {
      throw new Problem(405, "CHECKOUT_POST_REQUIRED", "Use POST to initiate this checkout");
    }
    if (req.method === "POST" || req.get("Sec-Fetch-Site") === "cross-site") {
      requireOrigin(req);
    }
    if (req.method === "POST") {
      verifyCsrf(req.get("X-CSRF-Token"), actor.csrfToken);
    }
    await ensureOutletCanCharge(prisma, outletSlug);
    const config = await assertAttemptGatewayConfig(prisma, tender.method, tender);
    const payload = await createGatewayCheckout(tender, config, { actor, req });
    respond.success(res, { code: paymentResponseCodes.PAYMENT_INITIATED, message: "Checkout available",
      data: {
        provider: tender.method, ...payload,
        ...(tender.method === "esewa" ? { paymentLink: createCheckoutLink(tender.slug, payload.expiresAt) } : {})
      },
    });
  }

  async getEsewaForm(req: Request, res: Response) {
    const { actor, outletSlug } = await outletRead(req, "payment.create");
    if (req.get("Sec-Fetch-Site") === "cross-site") requireOrigin(req);
    const tender = await findTender(prisma, outletSlug, outletParam(req, "tenderSlug"));
    if (!tender || tender.method !== "esewa" || tender.status !== "pending") throw new Problem(404, "TENDER_NOT_FOUND", "Pending eSewa tender not found.");
    await ensureOutletCanCharge(prisma, outletSlug);
    const config = await assertAttemptGatewayConfig(prisma, "esewa", tender);
    const payload = await createGatewayCheckout(tender, config, { actor, req });
    if (payload.kind !== "form") throw new Problem(500, "INVALID_CHECKOUT", "Invalid eSewa checkout");
    respond.success(res, { data: { action: payload.action, fields: payload.fields } });
  }
}

export default new CheckoutController();
