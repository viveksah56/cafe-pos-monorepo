import { Router } from "express";
import controller from "@/modules/cash-register/controllers/register.controller";

export const registerRoutes = Router({ mergeParams: true });

registerRoutes.get("/counter/registers", controller.listRegisters);
registerRoutes.post("/counter/registers/:registerSlug/open", controller.openRegisterDrawer);
registerRoutes.post("/counter/drawers/:drawerSlug/close", controller.closeDrawer);
