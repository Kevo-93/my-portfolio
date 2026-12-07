import "server-only";

import { createHash } from "node:crypto";

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

/*
 * Rate limiting for the contact form.
 *
 * Production: Upstash Redis – one shared counter for all serverless
 * instances. Locally (no Upstash variables): a simple in-memory counter,
 * which is good enough for development.
 *
 * Privacy: IP and e-mail addresses are never stored in plain text – only
 * a one-way hash, which expires automatically after the time window.
 */

type Limit = { requests: number; window: `${number} h` | `${number} m` };

const LIMITS = {
  /** per IP address */
  ip: { requests: 5, window: "1 h" },
  /** per e-mail address (protects inboxes from being flooded) */
  email: { requests: 3, window: "1 h" },
} satisfies Record<string, Limit>;

type LimitKind = keyof typeof LIMITS;

function hash(value: string): string {
  return createHash("sha256").update(`portfolio-contact:${value}`).digest("hex").slice(0, 32);
}

/* ---------------------------------------------------------------- Upstash */

// The Vercel Marketplace integration may name the variables either way
const redisUrl = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

const redis = redisUrl && redisToken ? new Redis({ url: redisUrl, token: redisToken }) : null;

const limiters: Record<LimitKind, Ratelimit> | null = redis
  ? {
      ip: new Ratelimit({
        redis,
        prefix: "contact:ip",
        limiter: Ratelimit.slidingWindow(LIMITS.ip.requests, LIMITS.ip.window),
      }),
      email: new Ratelimit({
        redis,
        prefix: "contact:email",
        limiter: Ratelimit.slidingWindow(LIMITS.email.requests, LIMITS.email.window),
      }),
    }
  : null;

if (!redis && process.env.NODE_ENV === "production") {
  console.warn("[rate-limit] Upstash is not configured – using in-memory fallback.");
}

/* ------------------------------------------------------- in-memory fallback */

const memory = new Map<string, number[]>();

function windowMs(window: Limit["window"]): number {
  const [amount, unit] = window.split(" ");
  return Number(amount) * (unit === "h" ? 3_600_000 : 60_000);
}

function memoryLimit(kind: LimitKind, key: string): boolean {
  const { requests, window } = LIMITS[kind];
  const now = Date.now();
  const id = `${kind}:${key}`;
  const recent = (memory.get(id) ?? []).filter((t) => now - t < windowMs(window));
  if (recent.length >= requests) {
    memory.set(id, recent);
    return false;
  }
  recent.push(now);
  memory.set(id, recent);
  return true;
}

/* ------------------------------------------------------------------ public */

/**
 * Returns true if the request may continue.
 * If Upstash itself fails, the request is allowed (the form keeps working)
 * and the problem is logged – honeypot and validation still protect it.
 */
export async function checkRateLimit(kind: LimitKind, value: string): Promise<boolean> {
  const key = hash(value.toLowerCase());

  if (!limiters) return memoryLimit(kind, key);

  try {
    const { success } = await limiters[kind].limit(key);
    return success;
  } catch {
    console.error("[rate-limit] Upstash request failed");
    return true;
  }
}
