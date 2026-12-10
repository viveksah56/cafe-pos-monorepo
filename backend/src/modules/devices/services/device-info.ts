import type { Request } from "express";

export type RequestDeviceInfo = {
  requestRef: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  deviceType: "desktop" | "mobile" | "tablet" | "pos_terminal" | "api_client" | "unknown";
  deviceOs: string;
  deviceBrowser: string;
};

function parseIp(req: Request): string | null {
  const forwarded = req.get("x-forwarded-for");
  const raw = forwarded ? forwarded.split(",")[0]?.trim() : (req.ip ?? req.socket?.remoteAddress ?? null);
  if (!raw) return null;
  return raw.replace(/^::ffff:/, "").slice(0, 64);
}

function detectOs(ua: string): string {
  if (/iphone|ipad|ipod/i.test(ua)) return "iOS";
  if (/android/i.test(ua)) return "Android";
  if (/mac os x|macintosh/i.test(ua)) return "macOS";
  if (/windows/i.test(ua)) return "Windows";
  if (/linux/i.test(ua)) return "Linux";
  return "Unknown";
}

function detectBrowser(ua: string): string {
  if (/dart|flutter|cafepos/i.test(ua)) return "Flutter/Dart";
  if (/edg\//i.test(ua)) return "Edge";
  if (/chrome|crios/i.test(ua)) return "Chrome";
  if (/firefox|fxios/i.test(ua)) return "Firefox";
  if (/safari/i.test(ua)) return "Safari";
  if (/curl|httpie|postman|insomnia|node|undici|axios|python/i.test(ua)) return "API Client";
  return "Unknown";
}

function detectDeviceType(ua: string, browser: string): RequestDeviceInfo["deviceType"] {
  if (!ua) return "unknown";
  if (/kds|pos-terminal|sunmi|imin|pax/i.test(ua)) return "pos_terminal";
  if (/ipad|tablet/i.test(ua)) return "tablet";
  if (/iphone|android|mobile|dart|flutter/i.test(ua)) return "mobile";
  if (browser === "API Client") return "api_client";
  if (/macintosh|windows|linux|x11/i.test(ua)) return "desktop";
  return "unknown";
}

export function extractDeviceInfo(req: Request): RequestDeviceInfo {
  const userAgentRaw = req.get("user-agent")?.trim() ?? "";
  const userAgent = userAgentRaw ? userAgentRaw.slice(0, 512) : null;
  const deviceOs = detectOs(userAgentRaw);
  const deviceBrowser = detectBrowser(userAgentRaw);
  const deviceType = detectDeviceType(userAgentRaw, deviceBrowser);
  const requestRef = (req.res?.locals?.requestRef as string | undefined) ?? null;

  return {
    requestRef,
    ipAddress: parseIp(req),
    userAgent,
    deviceType,
    deviceOs,
    deviceBrowser,
  };
}
