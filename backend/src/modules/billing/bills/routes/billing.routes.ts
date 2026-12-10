import { Router } from "express";
import billingController from "@/modules/billing/bills/controllers/billing.controller";

export const billingRoutes = Router({ mergeParams: true });

billingRoutes.get("/billing/bills", billingController.listBills);
billingRoutes.get("/billing/bills/:billSlug", billingController.getBill);
billingRoutes.get("/billing/orders/:orderSlug", billingController.getOrder);
billingRoutes.post("/billing/orders/:orderSlug/bills", billingController.createBills);
billingRoutes.post("/billing/counter-orders", billingController.createCounterOrders);
billingRoutes.post("/billing/bills/:billSlug/receipt", billingController.issueReceipt);

export default billingRoutes;
