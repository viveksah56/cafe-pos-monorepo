import { isIP } from "node:net";
import { z } from "zod";

const envBool = z.enum(["true", "false"]).transform(value => value === "true");
const emptyIsAbsent = (value: unknown) => value === "" ? undefined : value;
const portNumber = z.coerce.number().int().min(1).max(65535);
const setting = (min: number, max: number, fallback: number) =>
  z.coerce.number().int().min(min).max(max).default(fallback);
const csv = z.string().default("").transform(value => value.split(",").map(item => item.trim()).filter(Boolean));
const key = z.preprocess(emptyIsAbsent, z.string().regex(/^[A-Za-z0-9_-]{43}$/).optional());

function origin(value: string) {
  if (!/^https?:\/\/[^\s/?#@\\]+\/?$/i.test(value)) return;
  try {
    const url = new URL(value);
    if (["http:", "https:"].includes(url.protocol) && !url.username && !url.password &&
        url.pathname === "/" && !url.search && !url.hash) return url;
  } catch {
    // Treat malformed origins the same way as unsafe ones.
  }
}

function publicHttps(url: URL) {
  const host = url.hostname.replace(/\.$/, "").replace(/^\[|\]$/g, "");
  return url.protocol === "https:" && !isIP(host) && host.includes(".") &&
    !/(?:^|\.)(?:localhost|local|internal)$/.test(host);
}

function strongKey(value: string | undefined): boolean {
  if (!value) return false;
  const bytes = Buffer.from(value, "base64url");
  const printablePlaceholder = /placeholder|change.?me|example|demo.?secret|replace/i.test(bytes.toString("latin1"));
  return bytes.length === 32 && bytes.toString("base64url") === value &&
    new Set(bytes).size >= 16 && !printablePlaceholder && !/placeholder|changeme|example|replace/i.test(value);
}

export const environmentSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(?:ql)?$/ }),
  DATABASE_POOL_MAX: setting(1, 100, 8),
  TRUST_PROXY_HOPS: setting(0, 1, 0),
  TRUSTED_PROXY_IPS: csv,
  HOST: z.string().default("127.0.0.1"),
  PORT: portNumber.default(3001),
  PUBLIC_ORIGIN: z.string(),
  API_PUBLIC_ORIGIN: z.preprocess(emptyIsAbsent, z.string().optional()),
  CORS_ALLOWED_ORIGINS: csv,
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  SUBSCRIPTION_ENFORCEMENT: z.enum(["off", "managed"]).default("off"),
  ENABLE_LEGACY_API_V1: envBool.default(false),
  AUTH_TOKEN_SECRET: key,
  PAYMENT_ENCRYPTION_KEY: key,
  PLATFORM_SUBSCRIPTION_POLICY_REF: z.preprocess(emptyIsAbsent, z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{2,79}$/).optional()),
  PLATFORM_SUBSCRIPTION_TAX_BPS: z.preprocess(emptyIsAbsent, z.string().regex(/^\d{1,5}$/).transform(Number).pipe(z.number().max(10000)).optional()),
  ENABLE_MERCHANT_PAYMENTS: envBool.optional(),
  QUALIFIED_LIVE_PAYMENT_PROVIDERS: csv.pipe(z.array(z.enum(["esewa", "khalti"]))),
  COOKIE_SECURE: envBool.optional(),
  COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).default("lax"),
  REQUEST_BODY_LIMIT_BYTES: setting(1024, 131072, 32768),
  HTTP_HEADERS_TIMEOUT_MS: setting(1000, 60000, 10000),
  HTTP_REQUEST_TIMEOUT_MS: setting(1000, 120000, 20000),
  RATE_LIMIT_WINDOW_MS: setting(1000, 3600000, 600000),
  RATE_LIMIT_MAX_KEYS: setting(100, 50000, 5000),
  RATE_LIMIT_GENERAL: setting(1, 10000, 1200),
  RATE_LIMIT_LOGIN_IP: setting(1, 1000, 15),
  RATE_LIMIT_LOGIN_ACCOUNT_IP: setting(1, 1000, 8),
  RATE_LIMIT_RESET_IP: setting(1, 1000, 12),
  RATE_LIMIT_INVITE_IP: setting(1, 1000, 20),
  RATE_LIMIT_GUEST_READ: setting(1, 10000, 400),
  RATE_LIMIT_GUEST_WRITE: setting(1, 1000, 40),
  RATE_LIMIT_CHECKOUT: setting(1, 1000, 60),
  RATE_LIMIT_PAYMENT_VERIFY: setting(1, 1000, 120),
  RATE_LIMIT_STORE: z.enum(["memory", "redis"]).default("memory"),
  RATE_LIMIT_FAIL_CLOSED: envBool.default(false),
  REDIS_URL: z.preprocess(emptyIsAbsent, z.url({ protocol: /^rediss?$/ }).optional()),
  MAIL_PROVIDER: z.enum(["disabled", "smtp", "mailtrap", "google"]).default("disabled"),
  MAIL_HOST: z.preprocess(emptyIsAbsent, z.string().min(1).optional()),
  MAIL_PORT: z.preprocess(emptyIsAbsent, portNumber.optional()),
  MAIL_SECURE: envBool.optional(),
  MAIL_USER: z.preprocess(emptyIsAbsent, z.string().min(1).optional()),
  MAIL_PASS: z.preprocess(emptyIsAbsent, z.string().min(1).optional()),
  MAIL_FROM: z.preprocess(emptyIsAbsent, z.string().min(3).optional()),
  BACKUP_DIR: z.string().default("./backups"),
  BACKUP_ENCRYPTION_KEY: key,
  BACKUP_RETENTION_DAYS: setting(1, 3650, 30),
}).check(ctx => {
  const e = ctx.value;
  const issue = (path: string, message: string) => ctx.issues.push({ code: "custom", path: [path], input: undefined, message });
  if ((e.PLATFORM_SUBSCRIPTION_POLICY_REF === undefined) !== (e.PLATFORM_SUBSCRIPTION_TAX_BPS === undefined)) {
    issue("PLATFORM_SUBSCRIPTION_POLICY_REF", "Configure the policy reference and platform tax rate together.");
  }
  const production = e.NODE_ENV === "production";
  for (const [name, values] of [
    ["PUBLIC_ORIGIN", [e.PUBLIC_ORIGIN]], ["API_PUBLIC_ORIGIN", e.API_PUBLIC_ORIGIN ? [e.API_PUBLIC_ORIGIN] : []],
    ["CORS_ALLOWED_ORIGINS", e.CORS_ALLOWED_ORIGINS],
  ] as const) {
    if (values.some(value => {
      const url = origin(value);
      return !url || (production && !publicHttps(url));
    })) issue(name, production ? "Use named HTTPS origins without paths or credentials." : "Use HTTP origins without paths or credentials.");
  }

  if (e.TRUSTED_PROXY_IPS.some(ip => !isIP(ip) || ["0.0.0.0", "::"].includes(ip))) {
    issue("TRUSTED_PROXY_IPS", "List exact proxy IP addresses.");
  }
  if (e.TRUSTED_PROXY_IPS.length && e.TRUST_PROXY_HOPS !== 1) issue("TRUST_PROXY_HOPS", "Trusted proxy addresses require one hop.");
  if (e.HTTP_HEADERS_TIMEOUT_MS > e.HTTP_REQUEST_TIMEOUT_MS) issue("HTTP_HEADERS_TIMEOUT_MS", "Header timeout must not exceed request timeout.");
  const secure = e.COOKIE_SECURE ?? production;
  if (e.COOKIE_SAME_SITE === "none" && !secure) issue("COOKIE_SAME_SITE", "SameSite=None requires secure cookies.");
  if (e.RATE_LIMIT_STORE === "redis" && !e.REDIS_URL) {
    issue("REDIS_URL", "REDIS_URL is required when RATE_LIMIT_STORE=redis.");
  }
  if (e.MAIL_PROVIDER !== "disabled" && (!e.MAIL_HOST || !e.MAIL_USER || !e.MAIL_PASS || !e.MAIL_FROM)) {
    issue("MAIL_HOST", "Configure MAIL_HOST, MAIL_USER, MAIL_PASS, and MAIL_FROM when MAIL_PROVIDER is enabled.");
  }
  if (e.BACKUP_ENCRYPTION_KEY && !strongKey(e.BACKUP_ENCRYPTION_KEY)) {
    issue("BACKUP_ENCRYPTION_KEY", "Use a generated 32-byte backup encryption key.");
  }
  if (!production) return;
  if (e.TRUST_PROXY_HOPS !== 1 || !e.TRUSTED_PROXY_IPS.length) issue("TRUSTED_PROXY_IPS", "Production requires one explicitly trusted TLS proxy.");
  if (!secure) issue("COOKIE_SECURE", "Production requires secure cookies.");
  if (!strongKey(e.AUTH_TOKEN_SECRET)) issue("AUTH_TOKEN_SECRET", "Use a generated 32-byte signing key.");
  if ((e.ENABLE_MERCHANT_PAYMENTS || e.PAYMENT_ENCRYPTION_KEY) && !strongKey(e.PAYMENT_ENCRYPTION_KEY)) {
    issue("PAYMENT_ENCRYPTION_KEY", "Use a generated 32-byte merchant encryption key.");
  }
  if (e.PAYMENT_ENCRYPTION_KEY && e.AUTH_TOKEN_SECRET === e.PAYMENT_ENCRYPTION_KEY) {
    issue("PAYMENT_ENCRYPTION_KEY", "Use a key distinct from the signing key.");
  }
}).transform(e => ({
  ...e,
  PUBLIC_ORIGIN: new URL(e.PUBLIC_ORIGIN).origin,
  API_PUBLIC_ORIGIN: new URL(e.API_PUBLIC_ORIGIN ?? e.PUBLIC_ORIGIN).origin,
  CORS_ALLOWED_ORIGINS: new Set([e.PUBLIC_ORIGIN, ...e.CORS_ALLOWED_ORIGINS].map(value => new URL(value).origin)),
  COOKIE_SECURE: e.COOKIE_SECURE ?? e.NODE_ENV === "production",
  ENABLE_MERCHANT_PAYMENTS: e.ENABLE_MERCHANT_PAYMENTS ?? e.NODE_ENV !== "production",
}));
