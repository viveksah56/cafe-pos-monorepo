import { createHash } from "node:crypto";
import net from "node:net";
import tls from "node:tls";
import { MemoryStore, ipKeyGenerator, rateLimit, type IncrementResponse, type Store } from "express-rate-limit";
import type { Request } from "express";
import { env } from "@/config/env";
import { logger } from "@/infrastructure/logger/logger";
import { emailSchema } from "@/modules/auth/services/auth-input";
import { Problem } from "@/error/app.error";

export class BoundedStore extends MemoryStore {
  private has(key: string) {
    return this.current.has(key) || this.previous.has(key);
  }

  override async increment(key: string): Promise<IncrementResponse> {
    if (!this.has(key) && this.current.size + this.previous.size >= env.RATE_LIMIT_MAX_KEYS) {
      // Fail closed for unseen clients rather than evicting active counters.
      return { totalHits: Number.MAX_SAFE_INTEGER, resetTime: new Date(Date.now() + this.windowMs) };
    }
    return super.increment(key);
  }

  override async decrement(key: string) {
    if (this.has(key)) await super.decrement(key);
  }
}

function encodeRespCommand(args: string[]): string {
  return `*${args.length}\r\n` + args.map(a => `$${Buffer.byteLength(a)}\r\n${a}\r\n`).join("");
}

export async function execRedisCommand(redisUrl: string, commands: string[][], timeoutMs = 1500): Promise<number[]> {
  const url = new URL(redisUrl);
  const useTls = url.protocol === "rediss:";
  const host = url.hostname;
  const port = Number(url.port || (useTls ? 6380 : 6379));
  const password = url.password ? decodeURIComponent(url.password) : undefined;
  const db = url.pathname && url.pathname !== "/" ? Number(url.pathname.slice(1)) : 0;

  return new Promise((resolve, reject) => {
    const socket = useTls
      ? tls.connect({ host, port, servername: host })
      : net.createConnection({ host, port });

    const allCommands: string[][] = [];
    if (password) allCommands.push(["AUTH", password]);
    if (db > 0) allCommands.push(["SELECT", String(db)]);
    const prefixCount = allCommands.length;
    allCommands.push(...commands);

    let buffer = "";
    const timer = setTimeout(() => {
      socket.destroy();
      reject(new Error("Redis command timeout"));
    }, timeoutMs);

    socket.on("error", err => {
      clearTimeout(timer);
      reject(err);
    });

    socket.on("connect", () => {
      socket.write(allCommands.map(encodeRespCommand).join(""));
    });

    socket.on("data", chunk => {
      buffer += chunk.toString("utf8");
      const lines = buffer.split("\r\n");
      if (lines.length - 1 < allCommands.length) return;
      clearTimeout(timer);
      socket.end();
      const results: number[] = [];
      for (let i = prefixCount; i < allCommands.length; i++) {
        const line = lines[i] ?? "";
        if (line.startsWith("-")) {
          reject(new Error(`Redis error: ${line.slice(1)}`));
          return;
        }
        results.push(line.startsWith(":") ? Number(line.slice(1)) : 1);
      }
      resolve(results);
    });
  });
}

export class RedisRateLimitStore implements Store {
  windowMs = env.RATE_LIMIT_WINDOW_MS;
  private readonly fallback = new BoundedStore();
  readonly prefix: string;
  private readonly redisUrl: string;
  private readonly failClosed: boolean;

  constructor(prefix: string, redisUrl: string, failClosed: boolean) {
    this.prefix = prefix;
    this.redisUrl = redisUrl;
    this.failClosed = failClosed;
  }

  init(options: { windowMs: number }) {
    this.windowMs = options.windowMs;
    this.fallback.init(options as never);
  }

  async increment(key: string): Promise<IncrementResponse> {
    const fullKey = `cafepos:rl:${this.prefix}:${key}`;
    try {
      const [hits] = await execRedisCommand(this.redisUrl, [
        ["INCR", fullKey],
        ["PEXPIRE", fullKey, String(this.windowMs), "NX"],
      ]);
      return {
        totalHits: hits ?? 1,
        resetTime: new Date(Date.now() + this.windowMs),
      };
    } catch {
      logger.error("rate_limit.redis_unavailable", { prefix: this.prefix, failClosed: String(this.failClosed) });
      if (this.failClosed) {
        return { totalHits: Number.MAX_SAFE_INTEGER, resetTime: new Date(Date.now() + this.windowMs) };
      }
      return this.fallback.increment(key);
    }
  }

  async decrement(key: string): Promise<void> {
    const fullKey = `cafepos:rl:${this.prefix}:${key}`;
    try {
      await execRedisCommand(this.redisUrl, [["DECR", fullKey]]);
    } catch {
      await this.fallback.decrement(key);
    }
  }

  async resetKey(key: string): Promise<void> {
    const fullKey = `cafepos:rl:${this.prefix}:${key}`;
    try {
      await execRedisCommand(this.redisUrl, [["DEL", fullKey]]);
    } catch {
      await this.fallback.resetKey(key);
    }
  }
}

export function createRateLimitStore(prefix: string): Store {
  if (env.RATE_LIMIT_STORE === "redis" && env.REDIS_URL) {
    return new RedisRateLimitStore(prefix, env.REDIS_URL, env.RATE_LIMIT_FAIL_CLOSED);
  }
  return new BoundedStore();
}

export function credentialLimit(
  code: string, limit: number, skipSuccessfulRequests = false, keyGenerator?: (req: Request) => string, skip?: (req: Request) => boolean,
) {
  const id = code.toLowerCase().replaceAll("_", "-");
  const store = createRateLimitStore(id);
  return rateLimit({
    identifier: id,
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skipSuccessfulRequests,
    store,
    ...(keyGenerator ? { keyGenerator } : {}),
    ...(skip ? { skip } : {}),
    handler: (_req, _res, next) => next(new Problem(429, code, "Too many attempts. Try again later.")),
  });
}

export const loginAccountLimit = credentialLimit("SIGN_IN_ACCOUNT_LIMIT", env.RATE_LIMIT_LOGIN_ACCOUNT_IP, true, req => {
  const ip = ipKeyGenerator(req.ip ?? req.socket.remoteAddress ?? "0.0.0.0");
  const identifier = emailSchema.parse(req.body?.identifier);
  const account = createHash("sha256").update(identifier).digest("hex");
  return `${ip}:${account}`;
}, req => !emailSchema.safeParse(req.body?.identifier).success);
