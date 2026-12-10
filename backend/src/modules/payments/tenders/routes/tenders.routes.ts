import { credentialLimit } from "@/middleware/rate-limit.middleware";
import { env } from "@/config/env";
import floorCashController from "@/modules/payments/tenders/controllers/floor-cash.controller";
import { Router } from "express";
import controller from "@/modules/payments/tenders/controllers/tenders.controller";

export const tendersRoutes = Router({ mergeParams: true });

tendersRoutes.post("/billing/bills/:billSlug/tenders", controller.addTender);
tendersRoutes.post("/billing/tenders/:tenderSlug/verify", credentialLimit("PAYMENT_VERIFY_LIMIT", env.RATE_LIMIT_PAYMENT_VERIFY), controller.verifyTender);
tendersRoutes.post("/billing/receipts/:receiptSlug/refunds", controller.createRefund);
tendersRoutes.post("/floor/orders/:orderSlug/pay", floorCashController.payFloorOrder);
