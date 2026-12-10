import { Router } from "express";
import dashboardController from "@/modules/reports/dashboards/controllers/dashboard.controller";

export const dashboardRoutes = Router();

dashboardRoutes.get("/summary", dashboardController.summary);
dashboardRoutes.get("/platform", dashboardController.platform);
dashboardRoutes.get("/role-summary", dashboardController.roleSummary);

export default dashboardRoutes;
