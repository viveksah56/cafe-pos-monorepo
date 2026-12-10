import { Router } from "express";
import { env } from "@/config/env";
import { credentialLimit } from "@/middleware/rate-limit.middleware";
import { escalateReview, listReviews, readReview, resolveReview, verifyReview } from "../controllers/recovery.controller.js";

export const recoveryRoutes = Router({ mergeParams: true });
recoveryRoutes.get("/payments/reviews", listReviews);
recoveryRoutes.get("/payments/reviews/:tenderSlug", readReview);
recoveryRoutes.post("/payments/reviews/:tenderSlug/verify", credentialLimit("PAYMENT_VERIFY_LIMIT", env.RATE_LIMIT_PAYMENT_VERIFY), verifyReview);
recoveryRoutes.post("/payments/reviews/:tenderSlug/escalate", escalateReview);
recoveryRoutes.post("/payments/reviews/:tenderSlug/resolve", resolveReview);
