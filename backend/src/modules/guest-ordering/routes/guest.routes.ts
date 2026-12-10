import { env } from "@/config/env";
import { Router } from "express";
import { requireAllowedOrigin } from "@/middleware/auth.middleware";
import { credentialLimit } from "@/middleware/rate-limit.middleware";
import guestController from "@/modules/guest-ordering/controllers/guest.controller";

export const guestRoutes = Router();
export const guestStaffRoutes = Router({ mergeParams: true });

guestRoutes.get("/table/menu", credentialLimit("GUEST_RATE_LIMIT", env.RATE_LIMIT_GUEST_READ), guestController.menu);
guestRoutes.post("/table/orders", credentialLimit("GUEST_RATE_LIMIT", env.RATE_LIMIT_GUEST_WRITE), requireAllowedOrigin, guestController.submitOrder);
guestRoutes.get("/table/tracking", credentialLimit("GUEST_RATE_LIMIT", env.RATE_LIMIT_GUEST_READ), guestController.tracking);

guestStaffRoutes.post("/floor/tables/:tableSlug/menu-link", guestController.issueMenuLink);
guestStaffRoutes.get("/floor/guest-orders", guestController.listGuestOrders);
guestStaffRoutes.post("/floor/guest-orders/:guestOrderSlug/resolve", guestController.resolveGuestOrder);
