import { credentialLimit } from "@/middleware/rate-limit.middleware";
import { env } from "@/config/env";
import { Router } from "express";
import controller from "@/modules/payments/checkout/controllers/checkout.controller";

export const checkoutRoutes = Router({ mergeParams: true });

const checkoutLimit = credentialLimit("PAYMENT_CHECKOUT_LIMIT", env.RATE_LIMIT_CHECKOUT);

checkoutRoutes.get("/billing/tenders/:tenderSlug/checkout", checkoutLimit, controller.getCheckout);
checkoutRoutes.post("/billing/tenders/:tenderSlug/checkout", checkoutLimit, controller.getCheckout);
checkoutRoutes.get("/billing/tenders/:tenderSlug/esewa-form", checkoutLimit, controller.getEsewaForm);
