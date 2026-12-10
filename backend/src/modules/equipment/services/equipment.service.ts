import { assertQuotaAvailable, enforcementEnabled } from "@/modules/subscriptions/entitlements/services/entitlements.service";
import { Problem } from "@/error/index";
import { newSlug } from "@/shared/resources/slug";
import { registerInputSchema, stationInputSchema } from "@/modules/equipment/schema/equipment.schema";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import type { z } from "zod";

export async function createRegister(db: DatabaseTransaction, outletSlug: string, input: z.infer<typeof registerInputSchema>) {
  if (enforcementEnabled()) {
    const outlet = await db.outlets.findFirst({ where: { slug: outletSlug, resource_slugs: { archived_at: null } }, select: { business_slug: true } });
    if (!outlet) throw new Problem(404, "OUTLET_NOT_FOUND", "Outlet not found.");
    await assertQuotaAvailable(db, outlet.business_slug, "max_registers");
  }
  const slug = newSlug("register");
  await db.resource_slugs.create({ data: { slug, kind: "register" } });
  return db.registers.create({ data: { ...input, slug, outlet_slug: outletSlug }, select: { slug: true } });
}

export async function renameRegister(db: DatabaseTransaction, outletSlug: string, slug: string, input: z.infer<typeof registerInputSchema>) {
  const row = await db.registers.updateMany({ where: { slug, outlet_slug: outletSlug, resource_slugs: { archived_at: null } }, data: input });
  if (!row.count) throw new Problem(404, "REGISTER_NOT_FOUND", "Register not found.");
  return { slug };
}

export async function createStation(db: DatabaseTransaction, outletSlug: string, input: z.infer<typeof stationInputSchema>) {
  const slug = newSlug("station");
  await db.resource_slugs.create({ data: { slug, kind: "station" } });
  return db.stations.create({ data: { ...input, slug, outlet_slug: outletSlug }, select: { slug: true } });
}

export async function renameStation(db: DatabaseTransaction, outletSlug: string, slug: string, input: z.infer<typeof registerInputSchema>) {
  const row = await db.stations.updateMany({ where: { slug, outlet_slug: outletSlug, resource_slugs: { archived_at: null } }, data: input });
  if (!row.count) throw new Problem(404, "STATION_NOT_FOUND", "Station not found.");
  return { slug };
}
