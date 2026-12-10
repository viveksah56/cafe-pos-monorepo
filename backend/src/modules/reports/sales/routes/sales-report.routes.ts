import { Router } from "express";
import controller from "@/modules/reports/sales/controllers/sales-report.controller";

export const salesReportRoutes = Router({ mergeParams: true });

salesReportRoutes.get("/reports/sales", controller.salesReport);
