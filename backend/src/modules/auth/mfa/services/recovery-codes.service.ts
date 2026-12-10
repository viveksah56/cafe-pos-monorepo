import { randomBytes } from "node:crypto";
import { tokenDigest } from "@/shared/security/tokens";
import { newSlug } from "@/shared/resources/slug";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generatePlaintextRecoveryCodes(count = 8): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const bytes = randomBytes(10);
    let raw = "";
    for (const byte of bytes) {
      raw += CODE_ALPHABET[byte % CODE_ALPHABET.length];
    }
    codes.push(`${raw.slice(0, 5)}-${raw.slice(5, 10)}`);
  }
  return codes;
}

export function normalizeRecoveryCode(code: string): string {
  return code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export async function replaceRecoveryCodes(db: DatabaseTransaction, userSlug: string, count = 8): Promise<string[]> {
  await db.mfa_recovery_codes.deleteMany({ where: { user_slug: userSlug } });
  const plaintext = generatePlaintextRecoveryCodes(count);
  await db.mfa_recovery_codes.createMany({
    data: plaintext.map((code) => ({
      slug: newSlug("rcvy"),
      user_slug: userSlug,
      code_hash: tokenDigest(`mfa-rcvy:${userSlug}:${normalizeRecoveryCode(code)}`),
    })),
  });
  return plaintext;
}

export async function consumeRecoveryCode(db: DatabaseTransaction, userSlug: string, code: string): Promise<boolean> {
  const normalized = normalizeRecoveryCode(code);
  if (normalized.length < 8) return false;
  const hash = tokenDigest(`mfa-rcvy:${userSlug}:${normalized}`);
  const result = await db.mfa_recovery_codes.updateMany({
    where: {
      user_slug: userSlug,
      code_hash: hash,
      consumed_at: null,
    },
    data: { consumed_at: new Date() },
  });
  return result.count === 1;
}
