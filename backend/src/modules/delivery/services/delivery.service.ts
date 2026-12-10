import type { Request } from "express";
import { prisma } from "../../../infrastructure/database/client.js";
import { Problem } from "@/error/index";
import { serializableTransaction } from "@/infrastructure/database/transactions";
import { newSlug } from "@/shared/resources/slug";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { requireOutlet } from "@/modules/access-control/services/auth-policy";
import { recordAudit, staffAuditActor } from "@/modules/audit/services/audit.service";

export const DELIVERY_TRANSITIONS: Record<string, Set<string>> = {
  REQUESTED: new Set(["ASSIGNED", "CANCELLED"]),
  ASSIGNED: new Set(["ACCEPTED", "CANCELLED", "ASSIGNED"]),
  ACCEPTED: new Set(["PICKED_UP", "CANCELLED"]),
  PICKED_UP: new Set(["OUT_FOR_DELIVERY", "FAILED", "RETURNED"]),
  OUT_FOR_DELIVERY: new Set(["DELIVERED", "FAILED", "RETURNED"]),
  DELIVERED: new Set(),
  CANCELLED: new Set(),
  FAILED: new Set(["RETURNED", "ASSIGNED"]),
  RETURNED: new Set(),
};

export function assertValidDeliveryTransition(from: string, to: string) {
  const allowed = DELIVERY_TRANSITIONS[from];
  if (!allowed || !allowed.has(to)) {
    throw new Problem(409, "INVALID_DELIVERY_TRANSITION", `Cannot transition delivery from ${from} to ${to}.`);
  }
}

export async function listCouriers(actor: StaffSession, outletSlug: string) {
  requireOutlet(actor, outletSlug);
  const rows = await prisma.couriers.findMany({
    where: { business_slug: actor.businessSlug, outlet_slug: outletSlug },
    orderBy: { name: "asc" },
    take: 100,
  });
  return rows.map((c) => ({
    slug: c.slug,
    name: c.name,
    phone: c.phone,
    vehicleType: c.vehicle_type,
    available: c.available,
    active: c.active,
  }));
}

export async function createCourier(
  actor: StaffSession,
  outletSlug: string,
  input: { name: string; phone: string; vehicleType: string },
) {
  requireOutlet(actor, outletSlug);
  const created = await prisma.couriers.create({
    data: {
      slug: newSlug("cour"),
      business_slug: actor.businessSlug,
      outlet_slug: outletSlug,
      name: input.name.trim(),
      phone: input.phone.trim(),
      vehicle_type: input.vehicleType.trim(),
    },
  });
  return {
    slug: created.slug,
    name: created.name,
    phone: created.phone,
    vehicleType: created.vehicle_type,
    available: created.available,
    active: created.active,
  };
}

export async function listDeliveries(actor: StaffSession, outletSlug: string) {
  requireOutlet(actor, outletSlug);
  const rows = await prisma.deliveries.findMany({
    where: { business_slug: actor.businessSlug, outlet_slug: outletSlug },
    orderBy: { created_at: "desc" },
    take: 100,
  });
  return rows.map((d) => ({
    slug: d.slug,
    orderSlug: d.order_slug,
    courierSlug: d.courier_slug,
    deliveryAddress: d.delivery_address,
    deliveryFeePaisa: d.delivery_fee_paisa,
    codCollectiblePaisa: d.cod_collectible_paisa,
    codCollectedPaisa: d.cod_collected_paisa,
    codRemitted: d.cod_remitted,
    status: d.status,
    proofNote: d.proof_note,
    createdAt: d.created_at.toISOString(),
  }));
}

export async function createDelivery(
  actor: StaffSession,
  outletSlug: string,
  input: {
    orderSlug: string;
    deliveryAddress: string;
    instructions?: string;
    deliveryFeePaisa?: number;
    codCollectiblePaisa?: number;
  },
  req?: Request,
) {
  requireOutlet(actor, outletSlug);
  return serializableTransaction(async (tx) => {
    const order = await tx.orders.findFirst({
      where: { slug: input.orderSlug, outlet_slug: outletSlug, outlets: { business_slug: actor.businessSlug } },
      select: { slug: true },
    });
    if (!order) throw new Problem(404, "ORDER_NOT_FOUND", "Order not found at this outlet.");

    const created = await tx.deliveries.create({
      data: {
        slug: newSlug("deliv"),
        business_slug: actor.businessSlug,
        outlet_slug: outletSlug,
        order_slug: input.orderSlug,
        delivery_address: input.deliveryAddress.trim(),
        instructions: input.instructions?.trim() ?? null,
        delivery_fee_paisa: input.deliveryFeePaisa ?? 0,
        cod_collectible_paisa: input.codCollectiblePaisa ?? 0,
        status: "REQUESTED",
      },
    });
    await tx.delivery_events.create({
      data: {
        slug: newSlug("delev"),
        delivery_slug: created.slug,
        actor_user_slug: actor.userSlug,
        to_status: "REQUESTED",
      },
    });
    await recordAudit(tx, {
      ...staffAuditActor(actor),
      outletSlug,
      action: "delivery.created",
      outcome: "success",
      targetKind: "delivery",
      targetSlug: created.slug,
      req,
    });
    return { slug: created.slug, status: created.status, orderSlug: created.order_slug };
  });
}

export async function assignCourier(
  actor: StaffSession,
  outletSlug: string,
  deliverySlug: string,
  courierSlug: string,
  req?: Request,
) {
  requireOutlet(actor, outletSlug);
  return serializableTransaction(async (tx) => {
    const courier = await tx.couriers.findFirst({
      where: { slug: courierSlug, business_slug: actor.businessSlug, outlet_slug: outletSlug, active: true },
    });
    if (!courier) throw new Problem(404, "COURIER_NOT_AVAILABLE", "Courier not found or inactive.");

    const delivery = await tx.deliveries.findFirst({
      where: { slug: deliverySlug, business_slug: actor.businessSlug, outlet_slug: outletSlug },
    });
    if (!delivery) throw new Problem(404, "DELIVERY_NOT_FOUND", "Delivery not found.");
    assertValidDeliveryTransition(delivery.status, "ASSIGNED");

    if (delivery.courier_slug && delivery.status === "ASSIGNED") {
      throw new Problem(409, "DELIVERY_ALREADY_ASSIGNED", "Delivery is already assigned to a courier.");
    }

    const updated = await tx.deliveries.update({
      where: { slug: delivery.slug },
      data: { courier_slug: courier.slug, status: "ASSIGNED", assigned_at: new Date() },
    });
    await tx.delivery_events.create({
      data: {
        slug: newSlug("delev"),
        delivery_slug: delivery.slug,
        actor_user_slug: actor.userSlug,
        from_status: delivery.status,
        to_status: "ASSIGNED",
        note: `Assigned to ${courier.name}`,
      },
    });
    await recordAudit(tx, {
      ...staffAuditActor(actor),
      outletSlug,
      action: "delivery.assigned",
      outcome: "success",
      targetKind: "delivery",
      targetSlug: delivery.slug,
      req,
    });
    return { slug: updated.slug, status: updated.status, courierSlug: updated.courier_slug };
  });
}

export async function transitionDeliveryStatus(
  actor: StaffSession,
  outletSlug: string,
  deliverySlug: string,
  input: { status: string; proofNote?: string; codCollectedPaisa?: number; codRemitted?: boolean },
  req?: Request,
) {
  requireOutlet(actor, outletSlug);
  return serializableTransaction(async (tx) => {
    const delivery = await tx.deliveries.findFirst({
      where: { slug: deliverySlug, business_slug: actor.businessSlug, outlet_slug: outletSlug },
    });
    if (!delivery) throw new Problem(404, "DELIVERY_NOT_FOUND", "Delivery not found.");
    assertValidDeliveryTransition(delivery.status, input.status);
    if (input.status === "DELIVERED" && !input.proofNote?.trim()) {
      throw new Problem(400, "DELIVERY_PROOF_REQUIRED", "Proof of delivery note is required before marking DELIVERED.");
    }
    const collected = input.codCollectedPaisa ?? delivery.cod_collected_paisa;
    if (input.codRemitted === true && delivery.cod_collectible_paisa > 0 && collected <= 0) {
      throw new Problem(400, "COD_COLLECTION_REQUIRED", "Record collected COD cash before marking as remitted.");
    }

    const updated = await tx.deliveries.update({
      where: { slug: delivery.slug },
      data: {
        status: input.status,
        ...(input.proofNote ? { proof_note: input.proofNote.trim() } : {}),
        ...(input.codCollectedPaisa !== undefined ? { cod_collected_paisa: input.codCollectedPaisa } : {}),
        ...(input.codRemitted !== undefined ? { cod_remitted: input.codRemitted } : {}),
        ...(input.status === "PICKED_UP" ? { picked_up_at: new Date() } : {}),
        ...(input.status === "DELIVERED" ? { delivered_at: new Date() } : {}),
      },
    });
    await tx.delivery_events.create({
      data: {
        slug: newSlug("delev"),
        delivery_slug: delivery.slug,
        actor_user_slug: actor.userSlug,
        from_status: delivery.status,
        to_status: input.status,
        note: input.proofNote?.trim() ?? null,
      },
    });
    await recordAudit(tx, {
      ...staffAuditActor(actor),
      outletSlug,
      action: "delivery.status.updated",
      outcome: "success",
      targetKind: "delivery",
      targetSlug: delivery.slug,
      req,
      metadata: { from: delivery.status, to: input.status },
    });
    return {
      slug: updated.slug,
      status: updated.status,
      codCollectedPaisa: updated.cod_collected_paisa,
      codRemitted: updated.cod_remitted,
    };
  });
}
