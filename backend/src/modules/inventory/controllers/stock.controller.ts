import { respond } from "@/shared/http/api-response";
import { listStockItems, listStockMovements, listStockRecipes } from "@/modules/inventory/repositories/stock.repository";
import { scopedStock } from "@/modules/inventory/repositories/stock.repository";
import { createStockItem, adjustStock, replaceRecipe } from "@/modules/inventory/services/stock-commands.service";
import type { Request, Response } from "express";
import { prisma } from "@/infrastructure/database/client";
import { parseInput } from "@/shared/validation/input";
import { recipeInputSchema, stockAdjustmentSchema, stockInputSchema } from "@/modules/inventory/schema/stock.schema";
import { outletParam, outletRead, outletWrite } from "@/modules/outlets/services/outlet-policy";

class StockController {
  async listItems(req: Request, res: Response) {
    const { outletSlug } = await outletRead(req, "stock.view");
    const rows = await listStockItems(outletSlug);
    respond.success(res, { data: rows.map((item) => ({ ...item, low: item.quantity <= item.threshold })) });
  }

  async createItem(req: Request, res: Response) {
    const input = parseInput(stockInputSchema, req.body);
    const data = await outletWrite(req, "stock.manage", "stock.create", input, (db, _actor, outletSlug) =>
      createStockItem(db, outletSlug, input),
    );
    respond.created(res, { data });
  }

  async listMovements(req: Request, res: Response) {
    const { outletSlug } = await outletRead(req, "stock.view");
    const stock = await scopedStock(prisma, outletSlug, outletParam(req, "stockSlug"));
    const rows = await listStockMovements(stock.slug);
    respond.success(res, {
      data: rows.map((row) => ({
        slug: row.slug,
        change: row.change,
        reason: row.reason,
        createdAt: row.created_at.toISOString(),
        ticketSlug: row.ticket_slug,
      })),
    });
  }

  async createMovement(req: Request, res: Response) {
    const slug = outletParam(req, "stockSlug");
    const input = parseInput(stockAdjustmentSchema, req.body);
    const permission = { count: "stock.count", receive: "purchase.receive", waste: "stock.waste" } as const;
    const data = await outletWrite(req, permission[input.action], "stock.adjust", { slug, input }, (db, actor, outletSlug) =>
      adjustStock(db, actor, outletSlug, slug, input),
    );
    respond.created(res, { data });
  }

  async listRecipes(req: Request, res: Response) {
    const { outletSlug } = await outletRead(req, "stock.recipe.manage");
    const rows = await listStockRecipes(outletSlug);
    respond.success(res, {
      data: rows.map(({ recipes, ...product }) => ({
        ...product,
        ingredients: recipes.map((recipe) => ({ stockSlug: recipe.stock_slug, quantity: recipe.quantity })),
      })),
    });
  }

  async putRecipe(req: Request, res: Response) {
    const productSlug = outletParam(req, "productSlug");
    const input = parseInput(recipeInputSchema, req.body);
    const data = await outletWrite(req, "stock.recipe.manage", "stock.recipe", { productSlug, input }, (db, actor, outletSlug) =>
      replaceRecipe(db, actor, outletSlug, productSlug, input),
    );
    respond.success(res, { data });
  }
}

const stockController = new StockController();
export default stockController;
