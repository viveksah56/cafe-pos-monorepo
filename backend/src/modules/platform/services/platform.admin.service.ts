import type { z } from "zod";
import { Problem } from "@/error/app.error";
import { prisma } from "@/infrastructure/database/client";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import { GATEWAY_PROVIDERS } from "@/modules/payments/services/payments.constants";
import { getGatewayAdapter } from "@/modules/payments/gateways/gateway.registry";
import { newSlug } from "@/shared/resources/slug";
import type { Prisma } from "@/prisma/generated/client";
import type {
  announcementCreateSchema,
  couponCreateSchema,
  featureFlagUpdateSchema,
  platformSettingUpdateSchema,
  supportMessageCreateSchema,
  supportTicketCreateSchema,
  supportTicketUpdateSchema,
} from "../schema/platform.admin.schemas.js";

export async function listPlatformBusinesses(filters: {
  search?: string;
  status?: string;
  limit?: number;
}) {
  const limit = Math.min(Math.max(filters.limit ?? 50, 1), 100);
  const rows = await prisma.businesses.findMany({
    where: {
      ...(filters.search
        ? {
            OR: [
              { name: { contains: filters.search, mode: "insensitive" } },
              { slug: { contains: filters.search, mode: "insensitive" } },
              { support_email: { contains: filters.search, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(filters.status === "suspended"
        ? { resource_slugs: { archived_at: { not: null } } }
        : filters.status === "active"
          ? { resource_slugs: { archived_at: null } }
          : {}),
    },
    orderBy: [{ name: "asc" }],
    take: limit,
    select: {
      slug: true,
      name: true,
      tagline: true,
      support_email: true,
      resource_slugs: { select: { allocated_at: true, archived_at: true } },
      _count: { select: { outlets: true, users: true } },
      subscription: {
        select: {
          slug: true,
          status: true,
          price: {
            select: {
              interval: true,
              amount_minor: true,
              version: { select: { plan: { select: { slug: true, name: true } } } },
            },
          },
        },
      },
    },
  });

  return rows.map((b) => ({
    slug: b.slug,
    name: b.name,
    tagline: b.tagline,
    supportEmail: b.support_email,
    status: b.resource_slugs.archived_at ? "suspended" : "active",
    createdAt: b.resource_slugs.allocated_at.toISOString(),
    outletCount: b._count.outlets,
    userCount: b._count.users,
    subscription: b.subscription
      ? {
          slug: b.subscription.slug,
          status: b.subscription.status,
          planSlug: b.subscription.price.version.plan.slug,
          planName: b.subscription.price.version.plan.name,
          interval: b.subscription.price.interval,
          amountMinor: b.subscription.price.amount_minor,
        }
      : null,
  }));
}

export async function getPlatformBusinessDetail(businessSlug: string) {
  const business = await prisma.businesses.findUnique({
    where: { slug: businessSlug },
    select: {
      slug: true,
      name: true,
      tagline: true,
      support_email: true,
      support_phone: true,
      website_url: true,
      resource_slugs: { select: { allocated_at: true, archived_at: true } },
      outlets: {
        select: {
          slug: true,
          name: true,
          currency: true,
          resource_slugs: { select: { archived_at: true } },
          _count: { select: { registers: true, devices: true } },
        },
      },
      users: {
        select: {
          slug: true,
          email: true,
          name: true,
          role_slug: true,
          active: true,
          user_mfa_methods: { where: { enabled_at: { not: null } }, select: { slug: true } },
        },
        take: 50,
      },
      subscription: {
        include: {
          price: { include: { version: { include: { plan: true, features: true } } } },
          invoices: { orderBy: { created_at: "desc" }, take: 20 },
        },
      },
    },
  });
  if (!business) throw new Problem(404, "BUSINESS_NOT_FOUND", "Business not found.");

  return {
    slug: business.slug,
    name: business.name,
    tagline: business.tagline,
    supportEmail: business.support_email,
    supportPhone: business.support_phone,
    websiteUrl: business.website_url,
    status: business.resource_slugs.archived_at ? "suspended" : "active",
    createdAt: business.resource_slugs.allocated_at.toISOString(),
    outlets: business.outlets.map((o) => ({
      slug: o.slug,
      name: o.name,
      currency: o.currency,
      status: o.resource_slugs.archived_at ? "archived" : "active",
      registerCount: o._count.registers,
      deviceCount: o._count.devices,
    })),
    users: business.users.map((u) => ({
      slug: u.slug,
      email: u.email,
      name: u.name,
      roleSlug: u.role_slug,
      active: u.active,
      mfaEnabled: u.user_mfa_methods.length > 0,
    })),
    subscription: business.subscription
      ? {
          slug: business.subscription.slug,
          status: business.subscription.status,
          planName: business.subscription.price.version.plan.name,
          version: business.subscription.price.version.version,
          interval: business.subscription.price.interval,
          amountMinor: business.subscription.price.amount_minor,
          invoices: business.subscription.invoices.map((inv) => ({
            slug: inv.slug,
            invoiceNumber: inv.invoice_number,
            status: inv.status,
            totalMinor: inv.total_minor,
            dueAt: inv.due_at?.toISOString() ?? null,
            paidAt: inv.paid_at?.toISOString() ?? null,
          })),
        }
      : null,
  };
}

export async function listPlatformOutlets() {
  const rows = await prisma.outlets.findMany({
    orderBy: [{ name: "asc" }],
    take: 100,
    select: {
      slug: true,
      name: true,
      currency: true,
      businesses: { select: { slug: true, name: true } },
      resource_slugs: { select: { archived_at: true } },
      _count: { select: { registers: true, devices: true } },
    },
  });
  return rows.map((o) => ({
    slug: o.slug,
    name: o.name,
    currency: o.currency,
    businessSlug: o.businesses.slug,
    businessName: o.businesses.name,
    status: o.resource_slugs.archived_at ? "archived" : "active",
    registerCount: o._count.registers,
    deviceCount: o._count.devices,
  }));
}

export async function listPlatformUsers(search?: string) {
  const rows = await prisma.users.findMany({
    where: {
      removed_at: null,
      ...(search
        ? {
            OR: [
              { email: { contains: search, mode: "insensitive" } },
              { name: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ email: "asc" }],
    take: 100,
    select: {
      slug: true,
      email: true,
      name: true,
      role_slug: true,
      active: true,
      user_mfa_methods: { where: { enabled_at: { not: null } }, select: { slug: true } },
      businesses: { select: { slug: true, name: true } },
    },
  });
  return rows.map((u) => ({
    slug: u.slug,
    email: u.email,
    name: u.name,
    roleSlug: u.role_slug,
    active: u.active,
    mfaEnabled: u.user_mfa_methods.length > 0,
    businessSlug: u.businesses.slug,
    businessName: u.businesses.name,
  }));
}

export async function setPlatformUserStatus(
  db: DatabaseTransaction,
  userSlug: string,
  active: boolean,
  actorSlug: string,
) {
  if (userSlug === actorSlug && !active) {
    throw new Problem(409, "CANNOT_SUSPEND_SELF", "Cannot suspend your own administrator account.");
  }
  const updated = await db.users.updateMany({ where: { slug: userSlug }, data: { active } });
  if (!updated.count) throw new Problem(404, "USER_NOT_FOUND", "User not found.");
  return { slug: userSlug, active };
}

export async function listPlatformDevices() {
  const rows = await prisma.devices.findMany({
    orderBy: [{ slug: "asc" }],
    take: 100,
    select: {
      slug: true,
      label: true,
      revoked_at: true,
      outlets: { select: { slug: true, name: true, businesses: { select: { slug: true, name: true } } } },
    },
  });
  return rows.map((d) => ({
    slug: d.slug,
    label: d.label,
    revokedAt: d.revoked_at?.toISOString() ?? null,
    status: d.revoked_at ? "revoked" : "active",
    outletSlug: d.outlets.slug,
    outletName: d.outlets.name,
    businessSlug: d.outlets.businesses.slug,
    businessName: d.outlets.businesses.name,
  }));
}

export async function revokePlatformDevice(db: DatabaseTransaction, deviceSlug: string) {
  const now = new Date();
  const updated = await db.devices.updateMany({
    where: { slug: deviceSlug, revoked_at: null },
    data: { revoked_at: now },
  });
  if (!updated.count) throw new Problem(404, "DEVICE_NOT_FOUND", "Active device not found.");
  return { slug: deviceSlug, revokedAt: now.toISOString() };
}

export async function listPlatformInvoices() {
  const rows = await prisma.subscription_invoices.findMany({
    orderBy: [{ created_at: "desc" }],
    take: 100,
    include: {
      subscription: { select: { business: { select: { slug: true, name: true } } } },
    },
  });
  return rows.map((inv) => ({
    slug: inv.slug,
    invoiceNumber: inv.invoice_number,
    businessSlug: inv.business_slug,
    businessName: inv.subscription.business.name,
    status: inv.status,
    purpose: inv.purpose,
    currency: inv.currency,
    subtotalMinor: inv.subtotal_minor,
    taxMinor: inv.tax_minor,
    totalMinor: inv.total_minor,
    dueAt: inv.due_at?.toISOString() ?? null,
    paidAt: inv.paid_at?.toISOString() ?? null,
  }));
}

export async function listPlatformSubscriptionPayments() {
  const rows = await prisma.subscription_payments.findMany({
    orderBy: [{ created_at: "desc" }],
    take: 100,
    include: { invoice: { select: { business_slug: true } } },
  });
  return rows.map((p) => ({
    slug: p.slug,
    invoiceSlug: p.invoice_slug,
    businessSlug: p.invoice.business_slug,
    provider: p.provider,
    status: p.status,
    amountMinor: p.amount_minor,
    providerReference: p.provider_reference,
    createdAt: p.created_at.toISOString(),
  }));
}

export async function listCoupons() {
  const rows = await prisma.subscription_coupons.findMany({ orderBy: [{ created_at: "desc" }], take: 100 });
  return rows.map((c) => ({
    slug: c.slug,
    code: c.code,
    discountType: c.discount_type,
    discountValue: c.discount_value,
    active: c.active,
    maxRedemptions: c.max_redemptions,
    redemptionCount: c.redemption_count,
    expiresAt: c.expires_at?.toISOString() ?? null,
  }));
}

export async function createCoupon(
  db: DatabaseTransaction,
  actorSlug: string,
  input: z.infer<typeof couponCreateSchema>,
) {
  if (input.discountType === "percentage" && input.discountValue > 100) {
    throw new Problem(400, "INVALID_COUPON_DISCOUNT", "Percentage discount cannot exceed 100.");
  }
  const existing = await db.subscription_coupons.findUnique({ where: { code: input.code } });
  if (existing) throw new Problem(409, "COUPON_CODE_EXISTS", "Coupon code already exists.");

  const row = await db.subscription_coupons.create({
    data: {
      slug: newSlug("coupon"),
      code: input.code,
      discount_type: input.discountType,
      discount_value: input.discountValue,
      max_redemptions: input.maxRedemptions ?? null,
      expires_at: input.expiresAt ? new Date(input.expiresAt) : null,
      created_by: actorSlug,
    },
  });
  return { slug: row.slug, code: row.code };
}

export async function deactivateCoupon(db: DatabaseTransaction, slug: string) {
  const updated = await db.subscription_coupons.updateMany({ where: { slug }, data: { active: false } });
  if (!updated.count) throw new Problem(404, "COUPON_NOT_FOUND", "Coupon not found.");
  return { slug, active: false };
}

export async function getPlatformIntegrationsSummary() {
  const providers = GATEWAY_PROVIDERS.map((provider) => {
    let adapter: ReturnType<typeof getGatewayAdapter> | null = null;
    try {
      adapter = getGatewayAdapter(provider);
    } catch {
      adapter = null;
    }
    return {
      provider,
      implemented: Boolean(adapter),
      sandboxQualified: Boolean(adapter),
      productionQualified: false,
      status: adapter ? "sandbox_ready" : "disabled_unqualified",
    };
  });

  const [fiscalRecordsCount, failedFiscalCount, configuredGatewaysCount] = await Promise.all([
    prisma.fiscal_documents.count(),
    prisma.fiscal_documents.count({ where: { status: "failed" } }),
    prisma.outlet_payment_gateways.count({ where: { enabled: true } }),
  ]);

  return {
    paymentProviders: providers,
    configuredMerchantGateways: configuredGatewaysCount,
    fiscal: {
      authority: "Nepal IRD CBMS",
      totalRecords: fiscalRecordsCount,
      failedSubmissions: failedFiscalCount,
    },
  };
}

export async function getPlatformOperationsHealth() {
  const start = Date.now();
  await prisma.$queryRaw`SELECT 1`;
  const dbLatencyMs = Date.now() - start;
  const mem = process.memoryUsage();
  const [auditCount, retentionPolicies] = await Promise.all([
    prisma.audit_logs.count(),
    prisma.audit_retention_policies.count(),
  ]);
  return {
    apiStatus: "healthy",
    databaseStatus: "healthy",
    dbLatencyMs,
    uptimeSeconds: Math.round(process.uptime()),
    memoryRssMb: Math.round(mem.rss / (1024 * 1024)),
    auditEventsTotal: auditCount,
    retentionPoliciesConfigured: retentionPolicies,
    timestamp: new Date().toISOString(),
  };
}

export async function listSupportTickets() {
  const rows = await prisma.support_tickets.findMany({
    orderBy: [{ created_at: "desc" }],
    take: 100,
    include: {
      business: { select: { name: true } },
      messages: { orderBy: { created_at: "asc" } },
    },
  });
  return rows.map((t) => ({
    slug: t.slug,
    businessSlug: t.business_slug,
    businessName: t.business.name,
    requesterSlug: t.requester_slug,
    subject: t.subject,
    category: t.category,
    priority: t.priority,
    status: t.status,
    assignedTo: t.assigned_to,
    createdAt: t.created_at.toISOString(),
    messages: t.messages.map((m) => ({
      slug: m.slug,
      senderSlug: m.sender_slug,
      isInternal: m.is_internal,
      body: m.body,
      createdAt: m.created_at.toISOString(),
    })),
  }));
}

export async function createSupportTicket(
  db: DatabaseTransaction,
  actorSlug: string,
  input: z.infer<typeof supportTicketCreateSchema>,
) {
  const business = await db.businesses.findUnique({ where: { slug: input.businessSlug } });
  if (!business) throw new Problem(404, "BUSINESS_NOT_FOUND", "Business not found.");
  const row = await db.support_tickets.create({
    data: {
      slug: newSlug("ticket"),
      business_slug: input.businessSlug,
      requester_slug: actorSlug,
      subject: input.subject,
      category: input.category,
      priority: input.priority,
      status: "open",
      messages: {
        create: [{
          slug: newSlug("tmsg"),
          sender_slug: actorSlug,
          is_internal: false,
          body: input.message,
        }],
      },
    },
  });
  return { slug: row.slug, status: row.status };
}

export async function updateSupportTicket(
  db: DatabaseTransaction,
  ticketSlug: string,
  input: z.infer<typeof supportTicketUpdateSchema>,
) {
  const resolvedAt = input.status === "resolved" || input.status === "closed" ? new Date() : undefined;
  const updated = await db.support_tickets.updateMany({
    where: { slug: ticketSlug },
    data: {
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(input.assignedTo !== undefined ? { assigned_to: input.assignedTo } : {}),
      ...(resolvedAt ? { resolved_at: resolvedAt } : {}),
    },
  });
  if (!updated.count) throw new Problem(404, "TICKET_NOT_FOUND", "Support ticket not found.");
  return { slug: ticketSlug, ...input };
}

export async function addSupportTicketMessage(
  db: DatabaseTransaction,
  ticketSlug: string,
  senderSlug: string,
  input: z.infer<typeof supportMessageCreateSchema>,
) {
  const ticket = await db.support_tickets.findUnique({ where: { slug: ticketSlug } });
  if (!ticket) throw new Problem(404, "TICKET_NOT_FOUND", "Support ticket not found.");
  const msg = await db.support_ticket_messages.create({
    data: {
      slug: newSlug("tmsg"),
      ticket_slug: ticketSlug,
      sender_slug: senderSlug,
      is_internal: input.isInternal,
      body: input.body,
    },
  });
  return { slug: msg.slug, ticketSlug };
}

export async function listAnnouncements() {
  const rows = await prisma.announcements.findMany({ orderBy: [{ created_at: "desc" }], take: 50 });
  return rows.map((a) => ({
    slug: a.slug,
    title: a.title,
    body: a.body,
    severity: a.severity,
    status: a.status,
    targetScope: a.target_scope,
    publishedAt: a.published_at?.toISOString() ?? null,
    createdAt: a.created_at.toISOString(),
  }));
}

export async function createAnnouncement(
  db: DatabaseTransaction,
  actorSlug: string,
  input: z.infer<typeof announcementCreateSchema>,
) {
  const row = await db.announcements.create({
    data: {
      slug: newSlug("announce"),
      title: input.title,
      body: input.body,
      severity: input.severity,
      status: "draft",
      target_scope: input.targetScope,
      expires_at: input.expiresAt ? new Date(input.expiresAt) : null,
      created_by: actorSlug,
    },
  });
  return { slug: row.slug, status: row.status };
}

export async function publishAnnouncement(db: DatabaseTransaction, slug: string) {
  const now = new Date();
  const updated = await db.announcements.updateMany({
    where: { slug },
    data: { status: "published", published_at: now },
  });
  if (!updated.count) throw new Problem(404, "ANNOUNCEMENT_NOT_FOUND", "Announcement not found.");
  return { slug, status: "published", publishedAt: now.toISOString() };
}

export async function listPlatformAdministrators() {
  const rows = await prisma.users.findMany({
    where: { role_slug: "role-platform-admin", removed_at: null },
    select: {
      slug: true,
      email: true,
      name: true,
      active: true,
      user_mfa_methods: { where: { enabled_at: { not: null } }, select: { slug: true } },
    },
  });
  return rows.map((u) => ({
    slug: u.slug,
    email: u.email,
    name: u.name,
    active: u.active,
    mfaEnabled: u.user_mfa_methods.length > 0,
  }));
}

export async function listPlatformSecurityEvents() {
  const rows = await prisma.audit_logs.findMany({
    orderBy: [{ created_at: "desc" }],
    take: 50,
    select: {
      slug: true,
      action: true,
      outcome: true,
      actor_user_slug: true,
      actor_email: true,
      target_kind: true,
      target_slug: true,
      created_at: true,
    },
  });
  return rows.map((e) => ({
    slug: e.slug,
    action: e.action,
    outcome: e.outcome,
    actorSlug: e.actor_user_slug ?? e.actor_email ?? "system",
    targetKind: e.target_kind,
    targetSlug: e.target_slug,
    createdAt: e.created_at.toISOString(),
  }));
}

export async function listPlatformSettings() {
  const rows = await prisma.platform_settings.findMany({ orderBy: [{ category: "asc" }, { key: "asc" }] });
  return rows.map((r) => ({
    key: r.key,
    category: r.category,
    value: r.value,
    updatedBy: r.updated_by,
    updatedAt: r.updated_at.toISOString(),
  }));
}

export async function upsertPlatformSetting(
  db: DatabaseTransaction,
  category: string,
  actorSlug: string,
  input: z.infer<typeof platformSettingUpdateSchema>,
) {
  const row = await db.platform_settings.upsert({
    where: { key: input.key },
    create: {
      key: input.key,
      category,
      value: input.value as Prisma.InputJsonValue,
      updated_by: actorSlug,
    },
    update: {
      category,
      value: input.value as Prisma.InputJsonValue,
      updated_by: actorSlug,
    },
  });
  return { key: row.key, category: row.category };
}

export async function listFeatureFlags() {
  const rows = await prisma.platform_feature_flags.findMany({ orderBy: [{ key: "asc" }] });
  return rows.map((r) => ({
    key: r.key,
    enabled: r.enabled,
    description: r.description,
    rolloutScope: r.rollout_scope,
    updatedAt: r.updated_at.toISOString(),
  }));
}

export async function upsertFeatureFlag(
  db: DatabaseTransaction,
  key: string,
  actorSlug: string,
  input: z.infer<typeof featureFlagUpdateSchema>,
) {
  const row = await db.platform_feature_flags.upsert({
    where: { key },
    create: {
      key,
      enabled: input.enabled,
      description: input.description ?? "",
      rollout_scope: input.rolloutScope ?? "global",
      updated_by: actorSlug,
    },
    update: {
      enabled: input.enabled,
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.rolloutScope !== undefined ? { rollout_scope: input.rolloutScope } : {}),
      updated_by: actorSlug,
    },
  });
  return { key: row.key, enabled: row.enabled };
}
