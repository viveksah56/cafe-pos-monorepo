import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);
const keyLength = 64;
const dummySalt = Buffer.alloc(16);
const dummyDigest = Buffer.alloc(keyLength);

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const digest = await derive(password, salt, keyLength) as Buffer;
  return ["scrypt", salt.toString("base64url"), digest.toString("base64url")].join(":");
}

export async function verifyPassword(password: string, stored?: string) {
  const [scheme, saltPart, digestPart] = stored?.split(":") ?? [];
  const salt = saltPart ? Buffer.from(saltPart, "base64url") : dummySalt;
  const digest = digestPart ? Buffer.from(digestPart, "base64url") : dummyDigest;
  const validEncoding = scheme === "scrypt" && salt.length === 16 && digest.length === keyLength;
  const actual = await derive(password, validEncoding ? salt : dummySalt, keyLength) as Buffer;

  return timingSafeEqual(actual, validEncoding ? digest : dummyDigest) && validEncoding;
}
