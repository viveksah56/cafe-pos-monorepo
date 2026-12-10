import { Router } from "express";
import controller from "@/modules/payments/merchant-config/controllers/merchant-config.controller";

export const merchantConfigRoutes = Router({ mergeParams: true });

merchantConfigRoutes.get("/billing/methods", controller.methods);
merchantConfigRoutes.get("/billing/gateways", controller.listGateways);
merchantConfigRoutes.put("/billing/gateways/:provider", controller.upsertGateway);
