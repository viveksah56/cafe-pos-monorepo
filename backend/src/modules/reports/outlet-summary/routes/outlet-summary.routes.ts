import { Router } from "express";
import outletSummaryController from "@/modules/reports/outlet-summary/controllers/outlet-summary.controller";

export const outletSummaryRoutes = Router();

outletSummaryRoutes.get("/outlet-summary", outletSummaryController.getSummary);

export default outletSummaryRoutes;
