import { Router } from "express";
import controller from "@/modules/kitchen/controllers/prep.controller";

export const prepRoutes = Router({ mergeParams: true });

prepRoutes.get("/prep/stations", controller.listStations);
prepRoutes.get("/prep/stations/:stationSlug/tickets", controller.listStationTickets);
prepRoutes.post("/prep/tickets/:ticketSlug/advance", controller.advanceTicket);
