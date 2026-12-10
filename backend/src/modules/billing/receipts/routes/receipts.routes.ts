import { Router } from "express";
import controller from "@/modules/billing/receipts/controllers/receipts.controller";

export const receiptsRoutes = Router({ mergeParams: true });

receiptsRoutes.get("/counter/receipts/:receiptSlug", controller.getReceipt);

receiptsRoutes.get("/counter/receipts", controller.listReceipts);
receiptsRoutes.post("/counter/receipts/:receiptSlug/refund", controller.refundReceipt);
