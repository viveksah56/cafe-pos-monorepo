import { prisma } from "../../../infrastructure/database/client.js";
import { Problem } from "@/error/index";
import { newSlug } from "@/shared/resources/slug";
import type { StaffSession } from "@/modules/auth/services/session.service";

export async function listCustomers(actor: StaffSession, q?: string) {
  const needle = q?.trim();
  const rows = await prisma.customers.findMany({
    where: {
      business_slug: actor.businessSlug,
      ...(needle
        ? {
          OR: [
            { name: { contains: needle, mode: "insensitive" as const } },
            { phone: { contains: needle, mode: "insensitive" as const } },
            { email: { contains: needle, mode: "insensitive" as const } },
          ],
        }
        : {}),
    },
    orderBy: { created_at: "desc" },
    take: 100,
  });
  return rows.map((row) => ({
    slug: row.slug,
    businessSlug: row.business_slug,
    name: row.name,
    phone: row.phone,
    email: row.email,
    marketingOptIn: row.marketing_opt_in,
    active: row.active,
    createdAt: row.created_at.toISOString(),
  }));
}

export async function createCustomer(
  actor: StaffSession,
  input: { name: string; phone?: string; email?: string; marketingOptIn?: boolean },
) {
  const created = await prisma.customers.create({
    data: {
      slug: newSlug("cust"),
      business_slug: actor.businessSlug,
      name: input.name.trim(),
      phone: input.phone?.trim() ?? null,
      email: input.email?.trim().toLowerCase() ?? null,
      marketing_opt_in: input.marketingOptIn ?? false,
    },
  });
  return {
    slug: created.slug,
    businessSlug: created.business_slug,
    name: created.name,
    phone: created.phone,
    email: created.email,
    marketingOptIn: created.marketing_opt_in,
    active: created.active,
    createdAt: created.created_at.toISOString(),
  };
}

export async function getCustomer(actor: StaffSession, customerSlug: string) {
  const row = await prisma.customers.findFirst({
    where: { slug: customerSlug, business_slug: actor.businessSlug },
  });
  if (!row) throw new Problem(404, "CUSTOMER_NOT_FOUND", "Customer not found.");
  return {
    slug: row.slug,
    businessSlug: row.business_slug,
    name: row.name,
    phone: row.phone,
    email: row.email,
    marketingOptIn: row.marketing_opt_in,
    active: row.active,
    createdAt: row.created_at.toISOString(),
  };
}
