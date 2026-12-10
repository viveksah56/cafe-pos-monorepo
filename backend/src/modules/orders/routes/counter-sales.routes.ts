import { Router } from "express";
import controller from "@/modules/orders/controllers/counter-sales.controller";

export const counterSalesRoutes = Router({ mergeParams: true });

counterSalesRoutes.post("/counter/sales", controller.createSale);
