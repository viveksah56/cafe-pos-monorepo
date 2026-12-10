import { Router } from "express";
import { recoveryRoutes } from "@/modules/payments/recovery/routes/recovery.routes";
import { checkoutRoutes } from "@/modules/payments/checkout/routes/checkout.routes";
import { merchantConfigRoutes } from "@/modules/payments/merchant-config/routes/merchant-config.routes";
import { settlementsRoutes } from "@/modules/payments/settlements/routes/settlements.routes";
import { tendersRoutes } from "@/modules/payments/tenders/routes/tenders.routes";

export const paymentsRoutes = Router({ mergeParams: true });
paymentsRoutes.use(merchantConfigRoutes, checkoutRoutes, tendersRoutes, settlementsRoutes, recoveryRoutes);
