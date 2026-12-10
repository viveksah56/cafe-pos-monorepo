import { z } from "zod";

const version = z.number().int().positive().max(2_147_483_647);

export const escalationInput = z.strictObject({
  expectedVersion: version,
  caseReference: z.string().trim().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{2,79}$/).optional(),
});

export const releaseUnissuedInput = z.strictObject({ expectedVersion: version });
export const verifyReviewInput = z.strictObject({});
