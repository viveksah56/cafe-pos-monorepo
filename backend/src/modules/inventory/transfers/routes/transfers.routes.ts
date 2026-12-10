import { Router } from "express";
import controller from "@/modules/inventory/transfers/controllers/transfers.controller";

export const transfersRoutes = Router({ mergeParams: true });

transfersRoutes.get("/inventory/transfers", controller.listTransfers);
transfersRoutes.post("/inventory/transfers", controller.createTransfer);
transfersRoutes.post("/inventory/transfers/:transferSlug/advance", controller.advanceTransfer);
