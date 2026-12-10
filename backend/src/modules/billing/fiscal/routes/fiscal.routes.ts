import { Router } from "express";
import fiscalController from "@/modules/billing/fiscal/controllers/fiscal.controller";

export const fiscalRoutes = Router({ mergeParams: true });

fiscalRoutes.get("/billing/fiscal", fiscalController.list);
fiscalRoutes.post("/billing/fiscal", fiscalController.stage);
fiscalRoutes.get("/billing/fiscal/:fiscalSlug", fiscalController.preview);
fiscalRoutes.get("/billing/fiscal/:fiscalSlug/pdf", fiscalController.pdf);
fiscalRoutes.post("/billing/fiscal/:fiscalSlug/submit", fiscalController.submit);

export default fiscalRoutes;
