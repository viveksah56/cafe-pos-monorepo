import type { Request } from "express";
import { prisma } from "../../../infrastructure/database/client.js";
import { Problem } from "@/error/index";
import { serializableTransaction } from "@/infrastructure/database/transactions";
import { newSlug } from "@/shared/resources/slug";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { requireOutlet } from "@/modules/access-control/services/auth-policy";
import { recordAudit, staffAuditActor } from "@/modules/audit/services/audit.service";

export function calculateEarnedPoints(input: {
  eligibleAmountPaisa: number;
  earnPoints: number;
  earnPerAmountPaisa: number;
}): number {
  if (input.eligibleAmountPaisa <= 0 || input.earnPoints <= 0 || input.earnPerAmountPaisa <= 0) return 0;
  return Math.floor(input.eligibleAmountPaisa / input.earnPerAmountPaisa) * input.earnPoints;
}

export function calculateRedemptionDiscountPaisa(input: {
  requestedPoints: number;
  redeemPoints: number;
  rewardAmountPaisa: number;
}): number {
  if (input.requestedPoints <= 0 || input.redeemPoints <= 0 || input.rewardAmountPaisa <= 0) return 0;
  const units = Math.floor(input.requestedPoints / input.redeemPoints);
  return units * input.rewardAmountPaisa;
}

export async function listLoyaltyPrograms(actor: StaffSession) {
  const rows = await prisma.loyalty_programs.findMany({
    where: { business_slug: actor.businessSlug },
    orderBy: { version: "desc" },
    take: 20,
  });
  return rows.map((r) => ({
    slug: r.slug,
    name: r.name,
    version: r.version,
    earnPoints: r.earn_points,
    earnPerAmountPaisa: r.earn_per_amount_paisa,
    redeemPoints: r.redeem_points,
    rewardAmountPaisa: r.reward_amount_paisa,
    enabled: r.enabled,
    createdAt: r.created_at.toISOString(),
  }));
}

export async function createLoyaltyProgram(
  actor: StaffSession,
  input: {
    name: string;
    earnPoints: number;
    earnPerAmountPaisa: number;
    redeemPoints: number;
    rewardAmountPaisa: number;
    enabled: boolean;
  },
  req?: Request,
) {
  return serializableTransaction(async (tx) => {
    const latest = await tx.loyalty_programs.findFirst({
      where: { business_slug: actor.businessSlug },
      orderBy: { version: "desc" },
    });
    const version = (latest?.version ?? 0) + 1;
    const created = await tx.loyalty_programs.create({
      data: {
        slug: newSlug("lprog"),
        business_slug: actor.businessSlug,
        name: input.name.trim(),
        version,
        earn_points: input.earnPoints,
        earn_per_amount_paisa: input.earnPerAmountPaisa,
        redeem_points: input.redeemPoints,
        reward_amount_paisa: input.rewardAmountPaisa,
        enabled: input.enabled,
      },
    });
    await recordAudit(tx, {
      ...staffAuditActor(actor),
      action: "loyalty.program.created",
      outcome: "success",
      targetKind: "loyalty_program",
      targetSlug: created.slug,
      req,
      metadata: { version },
    });
    return {
      slug: created.slug,
      name: created.name,
      version: created.version,
      earnPoints: created.earn_points,
      earnPerAmountPaisa: created.earn_per_amount_paisa,
      redeemPoints: created.redeem_points,
      rewardAmountPaisa: created.reward_amount_paisa,
      enabled: created.enabled,
      createdAt: created.created_at.toISOString(),
    };
  });
}

export async function getCustomerLoyalty(actor: StaffSession, customerSlug: string) {
  const customer = await prisma.customers.findFirst({
    where: { slug: customerSlug, business_slug: actor.businessSlug },
  });
  if (!customer) throw new Problem(404, "CUSTOMER_NOT_FOUND", "Customer not found.");

  const account = await prisma.loyalty_accounts.findUnique({
    where: { business_slug_customer_slug: { business_slug: actor.businessSlug, customer_slug: customerSlug } },
  });
  const ledger = account
    ? await prisma.loyalty_ledger_entries.findMany({
      where: { account_slug: account.slug },
      orderBy: { created_at: "desc" },
      take: 50,
    })
    : [];

  return {
    customerSlug,
    pointsBalance: account?.points_balance ?? 0,
    ledger: ledger.map((e) => ({
      slug: e.slug,
      eventType: e.event_type,
      pointsDelta: e.points_delta,
      referenceType: e.reference_type,
      referenceSlug: e.reference_slug,
      ruleVersion: e.rule_version,
      reason: e.reason,
      createdAt: e.created_at.toISOString(),
    })),
  };
}

export async function awardLoyaltyPoints(
  actor: StaffSession,
  outletSlug: string,
  input: { customerSlug: string; billSlug: string; eligibleAmountPaisa: number },
  req?: Request,
) {
  requireOutlet(actor, outletSlug);
  return serializableTransaction(async (tx) => {
    const customer = await tx.customers.findFirst({
      where: { slug: input.customerSlug, business_slug: actor.businessSlug },
    });
    if (!customer) throw new Problem(404, "CUSTOMER_NOT_FOUND", "Customer not found.");

    const program = await tx.loyalty_programs.findFirst({
      where: { business_slug: actor.businessSlug, enabled: true },
      orderBy: { version: "desc" },
    });
    if (!program) throw new Problem(409, "LOYALTY_REWARD_UNAVAILABLE", "No active loyalty program configured.");

    const points = calculateEarnedPoints({
      eligibleAmountPaisa: input.eligibleAmountPaisa,
      earnPoints: program.earn_points,
      earnPerAmountPaisa: program.earn_per_amount_paisa,
    });
    if (points <= 0) {
      const currentAccount = await tx.loyalty_accounts.findUnique({
        where: { business_slug_customer_slug: { business_slug: actor.businessSlug, customer_slug: input.customerSlug } },
        select: { points_balance: true },
      });
      return { pointsAwarded: 0, pointsBalance: currentAccount?.points_balance ?? 0 };
    }

    const existingAward = await tx.loyalty_ledger_entries.findUnique({
      where: {
        business_slug_event_type_reference_type_reference_slug: {
          business_slug: actor.businessSlug,
          event_type: "EARN",
          reference_type: "bill",
          reference_slug: input.billSlug,
        },
      },
    });
    const account = await tx.loyalty_accounts.upsert({
      where: { business_slug_customer_slug: { business_slug: actor.businessSlug, customer_slug: input.customerSlug } },
      create: {
        slug: newSlug("lacc"),
        business_slug: actor.businessSlug,
        customer_slug: input.customerSlug,
        program_slug: program.slug,
        points_balance: existingAward ? 0 : points,
      },
      update: existingAward ? {} : { points_balance: { increment: points }, updated_at: new Date() },
    });

    if (existingAward) {
      return { pointsAwarded: 0, pointsBalance: account.points_balance, duplicate: true };
    }

    await tx.loyalty_ledger_entries.create({
      data: {
        slug: newSlug("lled"),
        business_slug: actor.businessSlug,
        outlet_slug: outletSlug,
        account_slug: account.slug,
        event_type: "EARN",
        points_delta: points,
        reference_type: "bill",
        reference_slug: input.billSlug,
        rule_version: program.version,
      },
    });
    await recordAudit(tx, {
      ...staffAuditActor(actor),
      outletSlug,
      action: "loyalty.points.earned",
      outcome: "success",
      targetKind: "loyalty_account",
      targetSlug: account.slug,
      req,
      metadata: { points, billSlug: input.billSlug },
    });
    return { pointsAwarded: points, pointsBalance: account.points_balance };
  });
}

export async function redeemLoyaltyPoints(
  actor: StaffSession,
  outletSlug: string,
  input: { customerSlug: string; billSlug: string; points: number },
  req?: Request,
) {
  requireOutlet(actor, outletSlug);
  return serializableTransaction(async (tx) => {
    const program = await tx.loyalty_programs.findFirst({
      where: { business_slug: actor.businessSlug, enabled: true },
      orderBy: { version: "desc" },
    });
    if (!program) throw new Problem(409, "LOYALTY_REWARD_UNAVAILABLE", "No active loyalty program configured.");

    const discountPaisa = calculateRedemptionDiscountPaisa({
      requestedPoints: input.points,
      redeemPoints: program.redeem_points,
      rewardAmountPaisa: program.reward_amount_paisa,
    });
    if (discountPaisa <= 0) {
      throw new Problem(400, "LOYALTY_REWARD_UNAVAILABLE", "Requested points do not meet minimum reward threshold.");
    }

    const account = await tx.loyalty_accounts.findUnique({
      where: { business_slug_customer_slug: { business_slug: actor.businessSlug, customer_slug: input.customerSlug } },
    });
    if (!account) {
      throw new Problem(400, "LOYALTY_BALANCE_INSUFFICIENT", "Insufficient loyalty points balance.");
    }

    const existingRedeem = await tx.loyalty_ledger_entries.findUnique({
      where: {
        business_slug_event_type_reference_type_reference_slug: {
          business_slug: actor.businessSlug,
          event_type: "REDEEM",
          reference_type: "bill",
          reference_slug: input.billSlug,
        },
      },
    });
    if (existingRedeem) {
      return {
        pointsRedeemed: 0,
        discountPaisa: 0,
        pointsBalance: account.points_balance,
        duplicate: true,
      };
    }

    const debited = await tx.loyalty_accounts.updateMany({
      where: { slug: account.slug, points_balance: { gte: input.points } },
      data: { points_balance: { decrement: input.points }, updated_at: new Date() },
    });
    if (debited.count !== 1) {
      throw new Problem(400, "LOYALTY_BALANCE_INSUFFICIENT", "Insufficient loyalty points balance.");
    }

    await tx.loyalty_ledger_entries.create({
      data: {
        slug: newSlug("lled"),
        business_slug: actor.businessSlug,
        outlet_slug: outletSlug,
        account_slug: account.slug,
        event_type: "REDEEM",
        points_delta: -input.points,
        reference_type: "bill",
        reference_slug: input.billSlug,
        rule_version: program.version,
      },
    });
    await recordAudit(tx, {
      ...staffAuditActor(actor),
      outletSlug,
      action: "loyalty.points.redeemed",
      outcome: "success",
      targetKind: "loyalty_account",
      targetSlug: account.slug,
      req,
      metadata: { points: input.points, discountPaisa, billSlug: input.billSlug },
    });
    return {
      pointsRedeemed: input.points,
      discountPaisa,
      pointsBalance: account.points_balance - input.points,
    };
  });
}
