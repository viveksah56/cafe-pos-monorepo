import { createHash, createHmac, randomBytes } from "node:crypto";
import { z } from "zod";
import { env } from "@/config/env";
import { Problem } from "@/error/app.error";

export const tokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
export const tokenDigest = (token: string) => createHash("sha256").update(token).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");

export function issuedToken(purpose: "invite" | "password-reset" | "device-enrollment" | "guest-visit" | "guest-tracking" | "payment-checkout", reference: string) {
  if (!env.AUTH_TOKEN_SECRET) throw new Problem(503, "AUTH_ISSUANCE_UNAVAILABLE", "Credential issuance is not configured");
  return createHmac("sha256", Buffer.from(env.AUTH_TOKEN_SECRET, "base64url"))
    .update(purpose).update(":").update(reference).digest("base64url");
}
