import type { Request, Response } from "express";
import { respond } from "@/shared/http/api-response";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { parseInput, slugSchema } from "@/shared/validation/input";
import {
  assignCourier,
  createCourier,
  createDelivery,
  listCouriers,
  listDeliveries,
  transitionDeliveryStatus,
} from "@/modules/delivery/services/delivery.service";
import type {
  AssignCourierInput,
  CreateCourierInput,
  CreateDeliveryInput,
  DeliveryStatusInput,
} from "@/modules/delivery/types/delivery.types";

class DeliveryController {
  async listCouriers(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const outletSlug = parseInput(slugSchema, req.params.outletSlug, "Invalid outlet slug");
    respond.success(res, { data: await listCouriers(actor, outletSlug) });
  }

  async createCourier(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const outletSlug = parseInput(slugSchema, req.params.outletSlug, "Invalid outlet slug");
    const body = res.locals.validatedBody as CreateCourierInput;
    respond.created(res, { data: await createCourier(actor, outletSlug, body) });
  }

  async listDeliveries(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const outletSlug = parseInput(slugSchema, req.params.outletSlug, "Invalid outlet slug");
    respond.success(res, { data: await listDeliveries(actor, outletSlug) });
  }

  async createDelivery(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const outletSlug = parseInput(slugSchema, req.params.outletSlug, "Invalid outlet slug");
    const body = res.locals.validatedBody as CreateDeliveryInput;
    respond.created(res, { data: await createDelivery(actor, outletSlug, body, req) });
  }

  async assign(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const outletSlug = parseInput(slugSchema, req.params.outletSlug, "Invalid outlet slug");
    const deliverySlug = parseInput(slugSchema, req.params.deliverySlug, "Invalid delivery slug");
    const body = res.locals.validatedBody as AssignCourierInput;
    respond.success(res, { data: await assignCourier(actor, outletSlug, deliverySlug, body.courierSlug, req) });
  }

  async transitionStatus(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const outletSlug = parseInput(slugSchema, req.params.outletSlug, "Invalid outlet slug");
    const deliverySlug = parseInput(slugSchema, req.params.deliverySlug, "Invalid delivery slug");
    const body = res.locals.validatedBody as DeliveryStatusInput;
    respond.success(res, { data: await transitionDeliveryStatus(actor, outletSlug, deliverySlug, body, req) });
  }
}

export const deliveryController = new DeliveryController();
export default deliveryController;
