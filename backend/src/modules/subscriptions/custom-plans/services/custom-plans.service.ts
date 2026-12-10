import type { z } from "zod";
import { Problem } from "@/error/app.error";
import { prisma } from "@/infrastructure/database/client";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import { newSlug } from "@/shared/resources/slug";
import { createPlan, planData, planVersions } from "../../plans/services/plans.service.js";
import { PlanStatus, PlanType, PlanVisibility } from "../../plans/types/plans.types.js";
import type {
  customPlanAssignSchema,
  customPlanRequestCreateSchema,
  customPlanRequestRejectSchema,
  platformCustomPlanCreateSchema,
} from "../schema/custom-plans.schemas.js";

export async function createCustomPlanRequest(
  db: DatabaseTransaction,
  businessSlug: string,
  requestedBy: string,
  input: z.infer<typeof customPlanRequestCreateSchema>,
) {
  const row = await db.custom_plan_requests.create({
    data: {
      slug: newSlug("cpr"),
      business_slug: businessSlug,
      requested_by: requestedBy,
      contact_email: input.contactEmail ?? null,
      requested_outlets: input.requestedOutlets ?? null,
      requested_staff: input.requestedStaff ?? null,
      requested_features: input.requestedFeatures,
      notes: input.notes,
      status: "submitted",
    },
  });
  return formatRequest(row);
}

export async function listPlatformCustomPlanRequests(status?: string) {
  const rows = await prisma.custom_plan_requests.findMany({
    where: status ? { status } : {},
    orderBy: [{ created_at: "desc" }],
    take: 100,
    include: {
      business: { select: { slug: true, name: true } },
    },
  });
  return rows.map((row) => ({
    ...formatRequest(row),
    businessName: row.business.name,
  }));
}

export async function createPlatformCustomPlan(
  db: DatabaseTransaction,
  actorSlug: string,
  input: z.infer<typeof platformCustomPlanCreateSchema>,
) {
  const created = await createPlan(db, {
    slug: input.slug,
    name: input.name,
    description: input.description,
    planType: PlanType.CUSTOM,
    status: input.publishImmediately ? PlanStatus.PUBLISHED : PlanStatus.DRAFT,
    visibility: PlanVisibility.PRIVATE,
    isRecommended: false,
    displayOrder: 999,
    badgeLabel: input.badgeLabel ?? "Custom",
    supportLevel: input.supportLevel,
    isQuoteBased: false,
    version: input.version,
  });

  let assignment: ReturnType<typeof formatAssignment> | null = null;
  if (input.businessSlug) {
    assignment = await assignCustomPlan(db, input.slug, actorSlug, {
      businessSlug: input.businessSlug,
      requestSlug: input.requestSlug,
      expiresAt: input.expiresAt,
      notes: input.notes,
    });
  }
  return { ...created, assignment };
}

export async function assignCustomPlan(
  db: DatabaseTransaction,
  planSlug: string,
  actorSlug: string,
  input: z.infer<typeof customPlanAssignSchema>,
) {
  const plan = await db.subscription_plans.findUnique({
    where: { slug: planSlug },
    include: { versions: planVersions },
  });
  if (!plan) throw new Problem(404, "PLAN_NOT_FOUND", "Subscription plan not found.");

  const business = await db.businesses.findUnique({ where: { slug: input.businessSlug } });
  if (!business) throw new Problem(404, "BUSINESS_NOT_FOUND", "Target business not found.");

  const expiresAt = input.expiresAt ? new Date(input.expiresAt) : null;
  const existing = await db.custom_plan_assignments.findUnique({
    where: { plan_slug_business_slug: { plan_slug: planSlug, business_slug: input.businessSlug } },
  });

  const row = existing
    ? await db.custom_plan_assignments.update({
        where: { slug: existing.slug },
        data: {
          assigned_by: actorSlug,
          status: "offered",
          expires_at: expiresAt,
          notes: input.notes ?? existing.notes,
          accepted_at: null,
        },
      })
    : await db.custom_plan_assignments.create({
        data: {
          slug: newSlug("cpa"),
          plan_slug: planSlug,
          business_slug: input.businessSlug,
          assigned_by: actorSlug,
          status: "offered",
          expires_at: expiresAt,
          notes: input.notes ?? null,
        },
      });

  if (input.requestSlug) {
    const firstPrice = plan.versions[0]?.prices[0];
    await db.custom_plan_requests.updateMany({
      where: { slug: input.requestSlug, business_slug: input.businessSlug },
      data: {
        status: "quoted",
        quoted_plan_slug: planSlug,
        quoted_price_minor: firstPrice?.amount_minor ?? null,
        quoted_interval: firstPrice?.interval ?? null,
        quote_expires_at: expiresAt,
        admin_notes: input.notes ?? null,
        reviewed_by: actorSlug,
        reviewed_at: new Date(),
      },
    });
  }

  return formatAssignment(row);
}

export async function rejectCustomPlanRequest(
  db: DatabaseTransaction,
  requestSlug: string,
  actorSlug: string,
  input: z.infer<typeof customPlanRequestRejectSchema>,
) {
  const updated = await db.custom_plan_requests.updateMany({
    where: { slug: requestSlug, status: { in: ["submitted", "under_review", "quoted"] } },
    data: {
      status: "rejected",
      admin_notes: input.adminNotes,
      reviewed_by: actorSlug,
      reviewed_at: new Date(),
    },
  });
  if (!updated.count) throw new Problem(404, "CUSTOM_PLAN_REQUEST_NOT_FOUND", "Custom plan request not found or already closed.");
  return { slug: requestSlug, status: "rejected" };
}

export async function listBusinessCustomPlanOffers(businessSlug: string) {
  const now = new Date();
  // Expire elapsed offers cleanly before returning
  await prisma.custom_plan_assignments.updateMany({
    where: { business_slug: businessSlug, status: "offered", expires_at: { lte: now } },
    data: { status: "expired" },
  });

  const [assignments, requests] = await Promise.all([
    prisma.custom_plan_assignments.findMany({
      where: { business_slug: businessSlug },
      orderBy: [{ created_at: "desc" }],
      include: {
        plan: {
          include: {
            versions: {
              where: { is_published: true },
              orderBy: { version: "desc" },
              take: 1,
              include: {
                prices: { orderBy: { interval: "asc" } },
                features: { orderBy: { feature_key: "asc" } },
                limits: { orderBy: { limit_key: "asc" } },
              },
            },
          },
        },
      },
    }),
    prisma.custom_plan_requests.findMany({
      where: { business_slug: businessSlug },
      orderBy: [{ created_at: "desc" }],
      take: 25,
    }),
  ]);

  return {
    offers: assignments
      .filter((a) => a.plan.status === PlanStatus.PUBLISHED)
      .map((a) => ({
        ...formatAssignment(a),
        plan: planData(a.plan),
      })),
    requests: requests.map(formatRequest),
  };
}

export async function acceptBusinessCustomPlanOffer(
  db: DatabaseTransaction,
  businessSlug: string,
  assignmentSlug: string,
) {
  const assignment = await db.custom_plan_assignments.findFirst({
    where: { slug: assignmentSlug, business_slug: businessSlug },
    include: { plan: { include: { versions: { where: { is_published: true }, orderBy: { version: "desc" }, take: 1, include: { prices: true } } } } },
  });
  if (!assignment) throw new Problem(404, "CUSTOM_PLAN_OFFER_NOT_FOUND", "Custom plan offer not found.");
  if (assignment.status === "revoked" || assignment.status === "expired") {
    throw new Problem(409, "CUSTOM_PLAN_OFFER_UNAVAILABLE", "This custom plan offer is no longer available.");
  }
  if (assignment.expires_at && assignment.expires_at <= new Date()) {
    await db.custom_plan_assignments.update({ where: { slug: assignment.slug }, data: { status: "expired" } });
    throw new Problem(409, "CUSTOM_PLAN_OFFER_EXPIRED", "This custom plan offer has expired.");
  }

  const now = new Date();
  await db.custom_plan_assignments.update({
    where: { slug: assignment.slug },
    data: { status: "accepted", accepted_at: now },
  });
  await db.custom_plan_requests.updateMany({
    where: { business_slug: businessSlug, quoted_plan_slug: assignment.plan_slug, status: "quoted" },
    data: { status: "accepted" },
  });

  return {
    slug: assignment.slug,
    planSlug: assignment.plan_slug,
    status: "accepted",
    acceptedAt: now.toISOString(),
    availablePrices: (assignment.plan.versions[0]?.prices ?? []).map((p) => ({
      slug: p.slug,
      interval: p.interval,
      amountMinor: p.amount_minor,
      currency: p.currency,
    })),
  };
}

function formatAssignment(row: {
  slug: string;
  plan_slug: string;
  business_slug: string;
  status: string;
  expires_at: Date | null;
  accepted_at: Date | null;
  notes: string | null;
  created_at: Date;
}) {
  return {
    slug: row.slug,
    planSlug: row.plan_slug,
    businessSlug: row.business_slug,
    status: row.status,
    expiresAt: row.expires_at?.toISOString() ?? null,
    acceptedAt: row.accepted_at?.toISOString() ?? null,
    notes: row.notes,
    createdAt: row.created_at.toISOString(),
  };
}

function formatRequest(row: {
  slug: string;
  business_slug: string;
  requested_by: string;
  contact_email: string | null;
  requested_outlets: number | null;
  requested_staff: number | null;
  requested_features: unknown;
  notes: string;
  status: string;
  quoted_plan_slug: string | null;
  quoted_price_minor: number | null;
  quoted_interval: string | null;
  quote_expires_at: Date | null;
  admin_notes: string | null;
  reviewed_at: Date | null;
  created_at: Date;
}) {
  return {
    slug: row.slug,
    businessSlug: row.business_slug,
    requestedBy: row.requested_by,
    contactEmail: row.contact_email,
    requestedOutlets: row.requested_outlets,
    requestedStaff: row.requested_staff,
    requestedFeatures: Array.isArray(row.requested_features) ? row.requested_features : [],
    notes: row.notes,
    status: row.status,
    quotedPlanSlug: row.quoted_plan_slug,
    quotedPriceMinor: row.quoted_price_minor,
    quotedInterval: row.quoted_interval,
    quoteExpiresAt: row.quote_expires_at?.toISOString() ?? null,
    adminNotes: row.admin_notes,
    reviewedAt: row.reviewed_at?.toISOString() ?? null,
    createdAt: row.created_at.toISOString(),
  };
}
