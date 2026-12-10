import { z } from "zod";
import { distinctSlugs, displayNameSchema, slugSchema } from "@/shared/validation/input";
import { emailSchema, newPasswordSchema } from "@/modules/auth/services/auth-input";
import { tokenSchema } from "@/shared/security/tokens";

const grants = { outletSlugs: distinctSlugs(), stationSlugs: distinctSlugs().optional() };

export const invitationInput = z.strictObject({
  identifier: emailSchema,
  roleSlug: slugSchema,
  ...grants,
  expiresAt: z.iso.datetime({ offset: true }),
}).refine(({ outletSlugs }) => outletSlugs.length > 0);

export const invitationAcceptance = z.strictObject({
  inviteToken: tokenSchema,
  displayName: displayNameSchema,
  password: newPasswordSchema,
});

export const membershipInput = z.strictObject({
  roleSlug: slugSchema,
  ...grants,
  outletSlugs: distinctSlugs(100),
  status: z.enum(["active", "suspended", "removed"]),
}).refine(({ status, outletSlugs, stationSlugs }) =>
  status === "active" ? outletSlugs.length > 0 : status !== "removed" || (outletSlugs.length === 0 && !stationSlugs?.length),
);
