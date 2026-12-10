import { Router } from "express";
import controller from "@/modules/suppliers/controllers/suppliers.controller";

export const suppliersRoutes = Router({ mergeParams: true });

suppliersRoutes.get("/purchasing/suppliers", controller.listSuppliers);
suppliersRoutes.post("/purchasing/suppliers", controller.createSupplier);
