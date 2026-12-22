import { z } from "zod";
import { readSessionUser } from "./auth.js";
import { json } from "./http.js";
import { platformStatus } from "./status.js";

const Item = z.object({
  id: z.string().min(1).max(80),
  email: z.string().email().max(160),
  title: z.string().min(1).max(160),
  template: z.enum(["classic", "modern", "creative"]),
  language: z.enum(["en", "ar"]),
  updatedAt: z.number().int().positive(),
  cv: z.record(z.unknown()).optional(),
});

const Body = z.object({ items: z.array(Item).max(60) });
export type LibraryItem = z.infer<typeof Item>;

const memory = new Map<string, LibraryItem[]>();

async function redis(command: string[]) {
  const url = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as { result?: unknown };
    return payload.result ?? null;
  } catch {
    return null;
  }
}

function key(email: string) {
  return `cvgulf:library:${email}`;
}

export async function readLibrary(email: string) {
  const local = memory.get(email);
  if (local) return local;
  const raw = await redis(["GET", key(email)]);
  if (typeof raw !== "string" || !raw) return [];
  try {
    const parsed = Body.parse({ items: JSON.parse(raw) });
    memory.set(email, parsed.items);
    return parsed.items;
  } catch {
    return [];
  }
}

async function writeLibrary(email: string, items: LibraryItem[]) {
  memory.set(email, items);
  if (platformStatus().storageConfigured) {
    const res = await redis(["SET", key(email), JSON.stringify(items)]);
    return res !== null;
  }
  return false;
}

export async function libraryRoute(request: Request) {
  const session = readSessionUser(request);
  if (!session) return json({ error: "Sign in to open your saved CVs.", code: "unauthorized" }, 401);
  if (request.method === "GET" || request.method === "HEAD") {
    return json({ items: await readLibrary(session.email), synced: platformStatus().storageConfigured });
  }
  if (request.method !== "PUT" && request.method !== "POST") return json({ error: "Method not allowed", code: "method" }, 405);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Request body must be JSON.", code: "invalid" }, 400);
  }
  const parsed = Body.safeParse(body);
  if (!parsed.success) return json({ error: "The CV library could not be saved.", code: "invalid" }, 400);
  const synced = await writeLibrary(session.email, parsed.data.items);
  return json({ items: parsed.data.items, synced });
}
