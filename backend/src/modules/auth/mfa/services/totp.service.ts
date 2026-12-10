import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { Problem } from "@/error/app.error";
import { openCredential } from "@/modules/payments/credentials/credential.crypto";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const TOTP_STEP_SECONDS = 30;
const TOTP_DIGITS = 6;

export function encodeBase32(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function decodeBase32(secret: string): Buffer {
  const clean = secret.replace(/=+$/g, "").replace(/\s+/g, "").toUpperCase();
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const char of clean) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) throw new Error("Invalid Base32 TOTP secret");
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

export function generateTotpSecret(): string {
  return encodeBase32(randomBytes(20));
}

export function buildOtpAuthUri(email: string, secret: string, issuer = "Cafe POS"): string {
  const label = encodeURIComponent(`${issuer}:${email}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=${TOTP_DIGITS}&period=${TOTP_STEP_SECONDS}`;
}

export function computeTotpCode(secret: string, timeStep: number): string {
  const key = decodeBase32(secret);
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(timeStep));
  const hmac = createHmac("sha1", key).update(counter).digest();
  const offset = hmac[hmac.length - 1]! & 0x0f;
  const binary =
    ((hmac[offset]! & 0x7f) << 24) |
    ((hmac[offset + 1]! & 0xff) << 16) |
    ((hmac[offset + 2]! & 0xff) << 8) |
    (hmac[offset + 3]! & 0xff);
  return String(binary % 10 ** TOTP_DIGITS).padStart(TOTP_DIGITS, "0");
}

export function verifyTotpCode(input: {
  secret: string;
  code: string;
  lastUsedTimeStep?: number | null;
  nowMs?: number;
  window?: number;
}): { valid: boolean; timeStep?: number } {
  const cleanCode = input.code.trim();
  if (!/^\d{6}$/.test(cleanCode)) return { valid: false };

  const currentStep = Math.floor((input.nowMs ?? Date.now()) / 1000 / TOTP_STEP_SECONDS);
  const tolerance = input.window ?? 1;
  const codeBuf = Buffer.from(cleanCode, "utf8");

  for (let offset = -tolerance; offset <= tolerance; offset++) {
    const step = currentStep + offset;
    if (input.lastUsedTimeStep !== null && input.lastUsedTimeStep !== undefined && step <= input.lastUsedTimeStep) {
      continue;
    }
    const expected = Buffer.from(computeTotpCode(input.secret, step), "utf8");
    if (timingSafeEqual(expected, codeBuf)) {
      return { valid: true, timeStep: step };
    }
  }
  return { valid: false };
}

export function totpSecretScope(userSlug: string): string {
  return `auth-totp-v1:${userSlug}`;
}

function totpEncryptionKey(): Buffer {
  const secret = process.env.AUTH_TOKEN_SECRET;
  if (!secret || !/^[A-Za-z0-9_-]{43}$/.test(secret)) {
    throw new Problem(503, "AUTH_ISSUANCE_UNAVAILABLE", "Authenticator enrollment is unavailable.");
  }
  return createHmac("sha256", Buffer.from(secret, "base64url")).update("auth-totp-encryption-v2").digest();
}

export function encryptTotpSecret(userSlug: string, secret: string): string {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", totpEncryptionKey(), nonce);
  cipher.setAAD(Buffer.from(`auth-totp-v2:${userSlug}`));
  const ciphertext = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return "v2." + Buffer.concat([nonce, cipher.getAuthTag(), ciphertext]).toString("base64url");
}

export function decryptTotpSecret(userSlug: string, encrypted: string): string {
  try {
    if (encrypted.startsWith("v1.")) return openCredential(encrypted, totpSecretScope(userSlug));
    if (!encrypted.startsWith("v2.")) throw new Error("Invalid TOTP ciphertext version");
    const payload = Buffer.from(encrypted.slice(3), "base64url");
    const decipher = createDecipheriv("aes-256-gcm", totpEncryptionKey(), payload.subarray(0, 12), { authTagLength: 16 });
    decipher.setAAD(Buffer.from(`auth-totp-v2:${userSlug}`));
    decipher.setAuthTag(payload.subarray(12, 28));
    return Buffer.concat([decipher.update(payload.subarray(28)), decipher.final()]).toString("utf8");
  } catch {
    throw new Problem(503, "MFA_SECRET_UNAVAILABLE", "Authenticator verification is unavailable.");
  }
}
