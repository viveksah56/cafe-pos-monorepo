import { Router } from "express";
import healthController from "@/modules/health/controllers/health.controller";

export const healthRoutes = Router();

healthRoutes.get("/live", healthController.live);
healthRoutes.get("/ready", healthController.ready);

export default healthRoutes;
