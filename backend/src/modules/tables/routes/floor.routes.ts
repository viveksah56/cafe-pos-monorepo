import { Router } from "express";
import floorController from "@/modules/tables/controllers/floor.controller";

export const floorRoutes = Router({ mergeParams: true });

floorRoutes.get("/floor/tables", floorController.listTables);
floorRoutes.post("/floor/tables", floorController.createTable);
floorRoutes.post("/floor/tables/:tableSlug/seat", floorController.seatTable);
floorRoutes.post("/floor/tables/:tableSlug/release", floorController.releaseTable);
floorRoutes.post("/floor/tables/:tableSlug/move", floorController.moveTable);
floorRoutes.get("/floor/reservations", floorController.listReservations);
floorRoutes.post("/floor/reservations", floorController.createReservation);
floorRoutes.post("/floor/reservations/:reservationSlug/cancel", floorController.cancelReservation);
floorRoutes.post("/floor/tables/:tableSlug/orders", floorController.sendTableOrder);
floorRoutes.post("/floor/orders/:orderSlug/void", floorController.voidTableOrder);

export default floorRoutes;
