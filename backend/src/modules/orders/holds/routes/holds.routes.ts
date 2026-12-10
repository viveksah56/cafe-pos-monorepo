import { Router } from "express";
import holdsController from "@/modules/orders/holds/controllers/holds.controller";

export const heldOrderRoutes = Router({ mergeParams: true });

heldOrderRoutes.get("/counter/holds", holdsController.list);
heldOrderRoutes.post("/counter/holds", holdsController.create);
heldOrderRoutes.post("/counter/holds/:heldOrderSlug/discard", holdsController.discard);

export default heldOrderRoutes;
