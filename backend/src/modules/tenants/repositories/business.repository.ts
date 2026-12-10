import { prisma } from "@/infrastructure/database/client";
import type { Prisma } from "@/prisma/generated/client";

export const businessSelect = {
  slug: true,
  name: true,
  tagline: true,
  logo_url: true,
  accent_color: true,
  support_email: true,
  support_phone: true,
  website_url: true,
} as const;

export type BusinessRow = Prisma.businessesGetPayload<{ select: typeof businessSelect }>;

export function findBusinessProfile(businessSlug: string) {
  return prisma.businesses.findFirst({
    where: { slug: businessSlug, resource_slugs: { archived_at: null } },
    select: businessSelect,
  });
}
