import type { IncomingMessage, ServerResponse } from "node:http";
import type { output, ZodTypeAny } from "zod";
import { AiError } from "../src/lib/ai-schemas.js";

const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 60;

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}

async function redisRateLimit(ip: string): Promise<boolean | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  const bucket = Math.floor(Date.now() / WINDOW_MS);
  const key = `cvgulf:rl:${ip}:${bucket}`;
  try {
    const response = await fetch(`${url}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify([
        ["INCR", key],
        ["EXPIRE", key, Math.ceil(WINDOW_MS / 1000) + 10],
      ]),
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as { result?: number }[];
    const count = Number(payload?.[0]?.result ?? 0);
    return count > MAX_REQUESTS_PER_WINDOW;
  } catch {
    return null;
  }
}

export async function rateLimit(request: Request) {
  const ip = clientIp(request);
  const distributedExceeded = await redisRateLimit(ip);
  if (distributedExceeded === true) {
    throw new AiError(429, "rate_limit", "Too many requests. Please wait a few minutes and try again.");
  }
  if (distributedExceeded === false) return;

  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((stamp) => now - stamp < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    throw new AiError(429, "rate_limit", "Too many requests. Please wait a few minutes and try again.");
  }
  recent.push(now);
  hits.set(ip, recent);
}

export function post<S extends ZodTypeAny>(schema: S, handle: (data: output<S>) => Promise<unknown>) {
  return async (request: Request) => {
    if (request.method !== "POST") return json({ error: "Method not allowed", code: "method" }, 405);
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Request body must be JSON.", code: "invalid" }, 400);
    }
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return json(
        {
          error: "Check the fields and try again.",
          code: "invalid",
          fields: parsed.error.issues.map((issue) => issue.path.join(".")).slice(0, 8),
        },
        400,
      );
    }
    try {
      await rateLimit(request);
      return json(await handle(parsed.data));
    } catch (error) {
      if (error instanceof AiError) return json({ error: error.message, code: error.code }, error.status);
      console.error("API route failed", error instanceof Error ? error.message : "");
      return json({ error: "Something went wrong. Your CV was not changed.", code: "upstream" }, 500);
    }
  };
}

export function nodeHandler(handle: (request: Request) => Promise<Response>) {
  return async function handler(req: IncomingMessage | Request, res?: ServerResponse) {
    if (req instanceof Request) return handle(req);
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    const host = req.headers.host ?? "localhost";
    const method = req.method ?? "GET";
    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (typeof value === "string") headers.set(key, value);
      else if (Array.isArray(value)) headers.set(key, value.join(", "));
    }
    const request = new Request(`https://${host}${req.url ?? "/"}`, {
      method,
      headers,
      body: method === "GET" || method === "HEAD" ? undefined : Buffer.concat(chunks),
    });
    const response = await handle(request);
    if (!res) return response;
    res.statusCode = response.status;
    const cookies = typeof response.headers.getSetCookie === "function" ? response.headers.getSetCookie() : [];
    response.headers.forEach((value, key) => {
      if (key.toLowerCase() === "set-cookie") return;
      res.setHeader(key, value);
    });
    if (cookies.length) res.setHeader("set-cookie", cookies);
    res.end(Buffer.from(await response.arrayBuffer()));
    return undefined;
  };
}
