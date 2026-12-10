import { Router } from "express";
import settlementsController from "@/modules/payments/settlements/controllers/settlements.controller";

export const settlementsRoutes = Router({ mergeParams: true });

settlementsRoutes.get("/billing/settlements", settlementsController.list);
settlementsRoutes.get("/billing/settlements/unmatched", settlementsController.unmatched);
settlementsRoutes.post("/billing/settlements", settlementsController.create);

export default settlementsRoutes;
