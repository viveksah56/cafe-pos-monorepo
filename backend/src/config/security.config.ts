import { BlockList, isIP } from "node:net";
import type { Request, RequestHandler } from "express";
import { env } from "./env.js";
import { Problem } from "@/error/app.error";

const proxies = new BlockList();
for (const address of env.TRUSTED_PROXY_IPS) {
  proxies.addAddress(address, isIP(address) === 6 ? "ipv6" : "ipv4");
}

export function isTrustedProxy(address: string) {
  const family = isIP(address);
  return family !== 0 && proxies.check(address, family === 6 ? "ipv6" : "ipv4");
}

export function trustProxy(address: string, hop: number) {
  if (hop !== 0 || !env.TRUST_PROXY_HOPS) return false;
  return env.TRUSTED_PROXY_IPS.length ? isTrustedProxy(address) : env.NODE_ENV !== "production";
}

const probe = /^\/api\/v[12]\/health\/(live|ready)$/;
export function isHealthProbe(req: Request) {
  return (req.method === "GET" || req.method === "HEAD") && probe.test(req.path);
}

export const requireSecureIngress: RequestHandler = (req, _res, next) => {
  if (env.NODE_ENV !== "production") return next();
  const peer = req.socket.remoteAddress ?? "";
  const forwarded = req.get("X-Forwarded-For");
  const proto = req.get("X-Forwarded-Proto");
  if (isHealthProbe(req) && ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(peer) && !forwarded && !proto) return next();
  if (!isTrustedProxy(peer) || proto !== "https" || !forwarded || !isIP(forwarded) ||
      req.get("Host")?.toLowerCase() !== new URL(env.API_PUBLIC_ORIGIN).host) {
    return next(new Problem(403, "HTTPS_INGRESS_REQUIRED", "Use the configured HTTPS API address."));
  }
  next();
};

const allowedHeaders = new Set(["authorization", "content-type", "idempotency-key", "x-csrf-token"]);
const allowedMethods = new Set(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"]);

export const browserOrigins: RequestHandler = (req, res, next) => {
  res.vary("Origin");
  const origin = req.get("Origin");
  const method = req.get("Access-Control-Request-Method");
  const preflight = req.method === "OPTIONS" && Boolean(method);
  if (!origin) return next();
  if (!env.CORS_ALLOWED_ORIGINS.has(origin)) return next(new Problem(403, "ORIGIN_DENIED", "The request origin is not allowed"));
  res.set({
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Expose-Headers": "X-Request-Id, X-Request-Ref, Retry-After, RateLimit, Content-Disposition",
  });
  if (!preflight) return next();
  res.vary("Access-Control-Request-Method");
  res.vary("Access-Control-Request-Headers");
  const headers = (req.get("Access-Control-Request-Headers") ?? "").split(",").map(h => h.trim().toLowerCase()).filter(Boolean);
  if (!allowedMethods.has(method!) || headers.some(header => !allowedHeaders.has(header))) {
    return next(new Problem(403, "CORS_PREFLIGHT_DENIED", "The requested method or headers are not allowed."));
  }
  res.set({
    "Access-Control-Allow-Methods": [...allowedMethods].join(", "),
    "Access-Control-Allow-Headers": [...allowedHeaders].join(", "),
    "Access-Control-Max-Age": "600",
  }).status(204).end();
};
