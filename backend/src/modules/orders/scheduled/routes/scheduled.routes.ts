import { Router } from "express";
import scheduledController from "@/modules/orders/scheduled/controllers/scheduled.controller";

export const scheduledRoutes = Router({ mergeParams: true });

scheduledRoutes.get("/fulfillment/scheduled", scheduledController.list);
scheduledRoutes.post("/fulfillment/scheduled", scheduledController.create);
scheduledRoutes.post("/fulfillment/scheduled/:scheduledSlug/advance", scheduledController.advance);

export default scheduledRoutes;
