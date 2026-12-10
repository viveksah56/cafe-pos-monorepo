import { catalogResponseCodes } from "@/modules/catalog/services/catalog.constants";
import { respond } from "@/shared/http/api-response";
import { queryOutletMenu } from "@/modules/catalog/repositories/catalog.repository";
import type { Request, Response } from "express";
import { Problem } from "@/error/index";
import { parseInput } from "@/shared/validation/input";
import { requirePermission } from "@/modules/access-control/services/auth-policy";
import { createProduct, menuWhere, productData, productSelect } from "@/modules/catalog/services/catalog.service";
import { availabilityInput, productInput } from "@/modules/catalog/schema/catalog.schemas";
import { outletParam as slug, outletRead as read, outletWrite as write } from "@/modules/outlets/services/outlet-policy";

class CatalogController {
  async getMenu(req: Request, res: Response) {
    const { actor, outletSlug } = await read(req, "catalog.read");
    const includeUnavailable = req.query.includeUnavailable === "true";
    if (includeUnavailable) requirePermission(actor, "catalog.availability.manage");
    const products = await queryOutletMenu(outletSlug, includeUnavailable);
    respond.success(res, { data: products.map(productData) });
  }

  async createMenu(req: Request, res: Response) {
    const input = parseInput(productInput, req.body, "Invalid menu item");
    const data = await write(req, "catalog.manage", "counter.product.create", input, (tx, _actor, outlet) =>
      createProduct(tx, outlet, input),
    );
    respond.created(res, { data, code: catalogResponseCodes.PRODUCT_CREATED, message: "Product created" });
  }

  async updateMenuAvailability(req: Request, res: Response) {
    const productSlug = slug(req, "productSlug");
    const input = parseInput(availabilityInput, req.body, "Invalid availability value");
    const data = await write(req, "catalog.availability.manage", "counter.product.availability", { productSlug, input }, async (tx, _actor, outlet) => {
      const product = await tx.products.findFirst({ where: { ...menuWhere(outlet), slug: productSlug }, select: { slug: true } });
      if (!product) throw new Problem(404, "PRODUCT_NOT_FOUND", "Menu item not found");
      return productData(await tx.products.update({ where: { slug: productSlug }, data: { available: input.available }, select: productSelect }));
    });
    respond.success(res, { data, code: catalogResponseCodes.PRODUCT_UPDATED, message: "Product updated" });
  }
}

export default new CatalogController();
