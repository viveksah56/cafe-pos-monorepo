import { Router } from "express";
import expoController from "@/modules/kitchen/expo/controllers/expo.controller";

export const expoRoutes = Router({ mergeParams: true });

expoRoutes.get("/prep/expo", expoController.list);
expoRoutes.post("/prep/expo/:orderSlug/handoff", expoController.handoff);

export default expoRoutes;
