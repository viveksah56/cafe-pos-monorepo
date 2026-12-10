import type { Request, Response } from "express";
import { respond } from "@/shared/http/api-response";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { parseInput, slugSchema } from "@/shared/validation/input";
import { createCustomer, getCustomer, listCustomers } from "@/modules/customers/services/customers.service";
import type { CreateCustomerInput } from "@/modules/customers/types/customers.types";

class CustomersController {
  async list(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const q = typeof req.query.q === "string" ? req.query.q : undefined;
    respond.success(res, { data: await listCustomers(actor, q) });
  }

  async create(_req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const body = res.locals.validatedBody as CreateCustomerInput;
    respond.created(res, { data: await createCustomer(actor, body) });
  }

  async getBySlug(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const customerSlug = parseInput(slugSchema, req.params.customerSlug, "Invalid customer slug");
    respond.success(res, { data: await getCustomer(actor, customerSlug) });
  }
}

export const customersController = new CustomersController();
export default customersController;
