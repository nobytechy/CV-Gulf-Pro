/**
 * Shared Upstash Redis access for payments, accounts, admin settings and limits.
 *
 * Two flavours:
 * - `redis()` returns null when Redis is not configured OR the call fails
 *   (the original, forgiving behaviour used by caches and optional features).
 * - `redisStrict()` returns null only when Redis is not configured, and THROWS
 *   StorageError when Redis is configured but unreachable or over quota.
 *   Payment and access checks use this so an outage never silently turns a
 *   paying customer into an unpaid one (or the reverse).
 */

export class StorageError extends Error {
  constructor(message = "Storage is temporarily unavailable. Please try again in a minute.") {
    super(message);
    this.name = "StorageError";
  }
}

export function storageConfigured() {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL?.trim() && process.env.UPSTASH_REDIS_REST_TOKEN?.trim());
}

async function call(command: (string | number)[]): Promise<unknown> {
  const url = process.env.UPSTASH_REDIS_REST_URL!.trim().replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN!.trim();
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(4000),
  });
  if (!response.ok) throw new StorageError();
  const payload = (await response.json()) as { result?: unknown; error?: string };
  if (payload.error) throw new StorageError();
  return payload.result ?? null;
}

export async function redis(command: (string | number)[]): Promise<unknown> {
  if (!storageConfigured()) return null;
  try {
    return await call(command);
  } catch {
    return null;
  }
}

export async function redisStrict(command: (string | number)[]): Promise<unknown> {
  if (!storageConfigured()) return null;
  try {
    return await call(command);
  } catch (error) {
    console.error("Redis call failed", command[0]);
    throw error instanceof StorageError ? error : new StorageError();
  }
}

export function parseJson<T>(raw: unknown): T | null {
  if (typeof raw !== "string" || !raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

const localHits = new Map<string, number[]>();

/**
 * Fixed-window counter. Returns true when `key` has gone over `max` hits in
 * `windowSeconds`. Uses Redis when configured, otherwise this instance's memory.
 */
export async function overLimit(key: string, max: number, windowSeconds: number): Promise<boolean> {
  if (storageConfigured()) {
    const bucket = Math.floor(Date.now() / (windowSeconds * 1000));
    const full = `cvgulf:lim:${key}:${bucket}`;
    const count = Number(await redis(["INCR", full]));
    if (count === 1) await redis(["EXPIRE", full, windowSeconds + 5]);
    if (Number.isFinite(count) && count > 0) return count > max;
  }
  const now = Date.now();
  const recent = (localHits.get(key) ?? []).filter((stamp) => now - stamp < windowSeconds * 1000);
  recent.push(now);
  localHits.set(key, recent);
  return recent.length > max;
}

/** Current count for `key` in this window, without adding a hit. */
export async function hitCount(key: string, windowSeconds: number): Promise<number> {
  if (storageConfigured()) {
    const bucket = Math.floor(Date.now() / (windowSeconds * 1000));
    const count = Number(await redis(["GET", `cvgulf:lim:${key}:${bucket}`]));
    if (Number.isFinite(count)) return count;
  }
  const now = Date.now();
  return (localHits.get(key) ?? []).filter((stamp) => now - stamp < windowSeconds * 1000).length;
}

/** Clears the counter for `key` (e.g. after a correct PIN). */
export async function clearHits(key: string, windowSeconds: number) {
  if (storageConfigured()) {
    const bucket = Math.floor(Date.now() / (windowSeconds * 1000));
    await redis(["DEL", `cvgulf:lim:${key}:${bucket}`]);
  }
  localHits.delete(key);
}

export function clientIp(request: Request) {
  const netlify = request.headers.get("x-nf-client-connection-ip");
  if (netlify) return netlify.trim();
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}

/** True on any hosted deployment (Vercel, Netlify or another serverless host), false on a local machine. */
export function isDeployed() {
  return Boolean(
    process.env.VERCEL ||
      process.env.NETLIFY ||
      process.env.SITE_ID ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.NODE_ENV === "production",
  );
}
