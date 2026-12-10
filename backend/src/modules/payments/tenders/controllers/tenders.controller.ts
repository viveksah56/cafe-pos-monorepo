import { paymentResponseCodes } from "@/modules/payments/services/payments.constants";
import { respond } from "@/shared/http/api-response";
import { prisma } from "@/infrastructure/database/client";
import { readCommandResult } from "@/infrastructure/database/idempotent-command";
import { PaymentError } from "@/modules/payments/services/payment.errors";
import { lookupGatewayTender, applyGatewayVerification, handleDuplicateVerification } from "@/modules/payments/tenders/services/verification.service";
import type { Request, Response } from "express";
import { Problem } from "@/error/index";
import { outletCommandScope, outletParam, outletRead, outletWrite } from "@/modules/outlets/services/outlet-policy";
import { idempotencySchema, parseInput } from "@/shared/validation/input";
import { isPrismaError } from "@/error/prisma.error";
import { requireOrigin } from "@/modules/access-control/services/auth-policy";
import { verifyCsrf } from "@/modules/auth/services/session.service";
import { refundInput, tenderInput } from "@/modules/payments/tenders/schema/tenders.schemas";
import { addTender, refundPayment } from "@/modules/payments/tenders/services/tenders.service";

type Verification = Awaited<ReturnType<typeof applyGatewayVerification>>;

function sendVerification(res: Response, data: Verification) {
  const pending = data.state === "pending";
  if (data.paymentStatus === "requires_review") return respond.success(res, {
    data, code: "PAYMENT_REQUIRES_REVIEW", message: "The amount remains reserved for payment review.",
  });
  return respond.success(res, {
    data,
    code: pending ? paymentResponseCodes.PAYMENT_PENDING : paymentResponseCodes.PAYMENT_VERIFIED,
    message: pending ? "Payment is still pending" : "Payment status verified",
  });
}

class TendersController {
  async addTender(req: Request, res: Response) {
    const billSlug = outletParam(req, "billSlug");
    const input = parseInput(tenderInput, req.body);
    try {
      const data = await outletWrite(req, "payment.create", "billing.tender", { billSlug, input }, (db, actor, outletSlug) =>
        addTender(db, actor, outletSlug, billSlug, input, req),
      );
      respond.created(res, { code: paymentResponseCodes.TENDER_RECORDED, message: "Tender recorded", data });
    } catch (error) {
      if (isPrismaError(error, "P2002")) throw new PaymentError("PAYMENT_REFERENCE_EXISTS");
      throw error;
    }
  }

  async verifyTender(req: Request, res: Response) {
    const slug = outletParam(req, "tenderSlug");
    requireOrigin(req);
    const { actor, outletSlug } = await outletRead(req, "payment.create");
    verifyCsrf(req.get("X-CSRF-Token"), actor.csrfToken);
    const key = parseInput(idempotencySchema, req.get("Idempotency-Key"), "A valid Idempotency-Key is required");
    const operation = "billing.tender.verify";
    const input = { slug };
    const replay = await readCommandResult<Verification>(prisma, outletCommandScope(actor, outletSlug), operation, key, input);
    if (replay !== undefined) {
      sendVerification(res, replay);
      return;
    }

    const result = await lookupGatewayTender(outletSlug, slug, { actor, req });
    try {
      const data = await outletWrite(req, "payment.create", operation, input, (db, actorTx, outlet) =>
        applyGatewayVerification(db, { actor: actorTx, req }, outlet, slug, result),
      );
      sendVerification(res, data);
    } catch (error) {
      await handleDuplicateVerification(error, result, { actor, req });
    }
  }

  async createRefund(req: Request, res: Response) {
    const receiptSlug = outletParam(req, "receiptSlug");
    const input = parseInput(refundInput, req.body);
    try {
      const data = await outletWrite(req, ["refund.create", "approval.decide"], "billing.refund", { receiptSlug, input }, (db, actor, outletSlug) =>
        refundPayment(db, actor, outletSlug, receiptSlug, input),
      );
      respond.created(res, { code: paymentResponseCodes.REFUND_COMPLETED, message: "Refund recorded", data });
    } catch (error) {
      if (isPrismaError(error, "P2002")) throw new Problem(409, "REFUND_REFERENCE_EXISTS", "This refund reference is already recorded at this outlet.");
      throw error;
    }
  }
}

export default new TendersController();
