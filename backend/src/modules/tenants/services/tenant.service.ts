import { provisionOutletDefaults } from "@/modules/outlets/services/outlet-provisioning.service";
import { ensureRolePresets } from "@/modules/access-control/services/role-presets.service";
import { z } from "zod";
import { currencySchema, saleCurrency } from "@/shared/money/currency";
import { Problem } from "@/error/index";
import { serializableTransaction } from "@/infrastructure/database/transactions";
import { displayNameSchema } from "@/shared/validation/input";
import { emailSchema, newPasswordSchema } from "@/modules/auth/services/auth-input";
import { newSlug } from "@/shared/resources/slug";
import { newToken, tokenDigest } from "@/shared/security/tokens";
import { isPrismaError } from "@/error/prisma.error";
import { hashPassword } from "@/modules/auth/services/password";
import { staffIdentity } from "@/modules/auth/services/session.service";

import { registrationSubscriptionSchema } from "@/modules/subscriptions/schema/subscriptions.schemas";
import { selectSubscription } from "@/modules/subscriptions/services/subscriptions.service";

import { assertQuotaAvailable, enforcementEnabled } from "@/modules/subscriptions/entitlements/services/entitlements.service";

export const timeZoneSchema = z.string().trim().min(1).max(64).refine((value) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}, "Enter a valid IANA time zone");

export const tenantRegistrationSchema = z.strictObject({
  businessName: displayNameSchema,
  outletName: displayNameSchema,
  ownerName: displayNameSchema,
  email: emailSchema,
  password: newPasswordSchema,
  timeZone: timeZoneSchema.default("Asia/Kathmandu"),
  currency: currencySchema.default(saleCurrency),
  rememberDevice: z.boolean().optional(),
  subscription: registrationSubscriptionSchema.optional(),
});

export async function registerTenant(input: z.infer<typeof tenantRegistrationSchema>) {
  if (enforcementEnabled() && !input.subscription) {
    throw new Problem(403, "SUBSCRIPTION_REQUIRED", "Choose a published subscription plan during registration.");
  }
  const passwordHash = await hashPassword(input.password);

  return serializableTransaction(async (tx) => {
    await ensureRolePresets(tx);
    const businessSlug = newSlug("business");
    const outletSlug = newSlug("outlet");
    const userSlug = newSlug("user");

    await tx.resource_slugs.createMany({
      data: [
        { slug: businessSlug, kind: "business" },
        { slug: outletSlug, kind: "outlet" },
        { slug: userSlug, kind: "user" },
      ],
    });
    await tx.businesses.create({
      data: { slug: businessSlug, name: input.businessName },
    });
    await tx.outlets.create({
      data: {
        slug: outletSlug,
        business_slug: businessSlug,
        name: input.outletName,
        time_zone: input.timeZone,
        currency: input.currency,
      },
    });
    await provisionOutletDefaults(tx, outletSlug);
    try {
      await tx.users.create({
        data: {
          slug: userSlug,
          business_slug: businessSlug,
          email: input.email,
          name: input.ownerName,
          role_slug: "role-owner",
          password_hash: passwordHash,
        },
      });
    } catch (error) {
      if (isPrismaError(error, "P2002")) throw new Problem(409, "EMAIL_TAKEN", "This email is already registered");
      throw error;
    }
    await tx.outlet_memberships.create({
      data: { user_slug: userSlug, outlet_slug: outletSlug },
    });

    if (input.subscription) {
      await selectSubscription(tx, businessSlug, input.subscription.priceSlug, input.subscription.startTrial, { userSlug }, new Date());
      for (const limit of ["max_outlets", "max_staff", "max_registers"] as const) {
        await assertQuotaAvailable(tx, businessSlug, limit, 0);
      }
    }

    const user = await tx.users.findUniqueOrThrow({
      where: { slug: userSlug },
      include: {
        roles: { include: { resource_slugs: true } },
        resource_slugs: { select: { archived_at: true } },
        businesses: { select: { resource_slugs: { select: { archived_at: true } } } },
      },
    });
    const identity = await staffIdentity(tx, user);
    if (!identity) {
      throw new Problem(500, "OWNER_SESSION_UNAVAILABLE", "The owner account could not be initialized.");
    }

    const token = newToken();
    const csrfToken = newToken();
    const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);
    await tx.staff_sessions.create({
      data: {
        token_hash: tokenDigest(token),
        user_slug: userSlug,
        csrf_token: csrfToken,
        expires_at: expiresAt,
      },
    });

    return {
      token,
      data: {
        ...identity,
        csrfToken,
        expiresAt: expiresAt.toISOString(),
      },
    };
  });
}
