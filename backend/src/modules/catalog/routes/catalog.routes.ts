import { Router } from "express";
import controller from "@/modules/catalog/controllers/catalog.controller";

export const catalogRoutes = Router({ mergeParams: true });

catalogRoutes.get("/counter/menu", controller.getMenu);
catalogRoutes.post("/counter/menu", controller.createMenu);
catalogRoutes.patch("/counter/menu/:productSlug", controller.updateMenuAvailability);
