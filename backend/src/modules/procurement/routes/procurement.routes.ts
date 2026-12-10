import { Router } from "express";
import procurementController from "@/modules/procurement/controllers/procurement.controller";

export const procurementRoutes = Router({ mergeParams: true });

procurementRoutes.get("/purchasing/orders", procurementController.listOrders);
procurementRoutes.post("/purchasing/orders", procurementController.createOrder);
procurementRoutes.post("/purchasing/orders/:purchaseSlug/advance", procurementController.advanceOrder);

export default procurementRoutes;
