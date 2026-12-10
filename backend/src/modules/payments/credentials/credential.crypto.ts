import { randomBytes, createCipheriv, createDecipheriv, createHmac } from "node:crypto";
import { PaymentError } from "@/modules/payments/services/payment.errors";
function key() {
  const value = process.env.PAYMENT_ENCRYPTION_KEY;
  if (!value || !/^[A-Za-z0-9_-]{43}$/.test(value) || Buffer.from(value, "base64url").length !== 32) throw new PaymentError("PAYMENT_KEY_UNAVAILABLE");
  return Buffer.from(value, "base64url");
}
export function sealCredential(value: string, scope: string): string {
  const iv = randomBytes(12); const cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(Buffer.from(scope));
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), encrypted.toString("base64url")].join(".");
}
export function openCredential(value: string, scope: string): string {
  if (!value.startsWith("v1.")) throw new PaymentError("PAYMENT_CREDENTIAL_MIGRATION_REQUIRED");
  const master = key();
  try {
    const [version, iv, tag, data, ...rest] = value.split(".");
    if (version !== "v1" || !iv || !tag || !data || rest.length) throw new Error();
    const nonce = Buffer.from(iv, "base64url");
    const authTag = Buffer.from(tag, "base64url");
    if (nonce.length !== 12 || authTag.length !== 16) throw new Error();
    const decipher = createDecipheriv("aes-256-gcm", master, nonce, { authTagLength: 16 });
    decipher.setAAD(Buffer.from(scope));
    decipher.setAuthTag(authTag);
    return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
  } catch { throw new PaymentError("PAYMENT_CREDENTIAL_INVALID"); }
}
export const credentialScope = (outlet: string, provider: string, mode: string, merchant: string) => JSON.stringify([outlet, provider, mode, merchant]);
export function credentialDigest(value: string) { return createHmac("sha256", key()).update("idempotency:").update(value).digest("hex"); }
