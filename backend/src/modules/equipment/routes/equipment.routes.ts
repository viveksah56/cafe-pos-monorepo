import { Router } from "express";
import equipmentController from "@/modules/equipment/controllers/equipment.controller";

export const equipmentRoutes = Router({ mergeParams: true });

equipmentRoutes.get("/equipment/registers", equipmentController.listRegisters);
equipmentRoutes.post("/equipment/registers", equipmentController.createRegister);
equipmentRoutes.patch("/equipment/registers/:registerSlug", equipmentController.renameRegister);
equipmentRoutes.post("/equipment/stations", equipmentController.createStation);
equipmentRoutes.patch("/equipment/stations/:stationSlug", equipmentController.renameStation);
equipmentRoutes.get("/equipment/devices", equipmentController.listDevices);

export default equipmentRoutes;
