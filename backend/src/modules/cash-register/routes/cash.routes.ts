import { Router } from "express";
import cashController from "@/modules/cash-register/controllers/cash.controller";

export const cashRoutes = Router({ mergeParams: true });

cashRoutes.post("/counter/drawers/:drawerSlug/movements", cashController.adjustDrawer);
cashRoutes.get("/counter/daybook", cashController.daybook);
cashRoutes.get("/counter/drawers", cashController.listDrawers);

export default cashRoutes;
