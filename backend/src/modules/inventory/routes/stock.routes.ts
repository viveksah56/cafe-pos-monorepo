import { Router } from "express";
import stockController from "@/modules/inventory/controllers/stock.controller";

export const stockRoutes = Router({ mergeParams: true });

stockRoutes.get("/inventory/items", stockController.listItems);
stockRoutes.post("/inventory/items", stockController.createItem);
stockRoutes.get("/inventory/items/:stockSlug/movements", stockController.listMovements);
stockRoutes.post("/inventory/items/:stockSlug/movements", stockController.createMovement);
stockRoutes.get("/inventory/recipes", stockController.listRecipes);
stockRoutes.put("/inventory/recipes/:productSlug", stockController.putRecipe);

export default stockRoutes;
