import { z } from "zod";
import { readSessionUser } from "./auth.js";
import { json } from "./http.js";
import { platformStatus } from "./status.js";

const Item = z.object({
  id: z.string().min(4).max(80),
  company: z.string().max(160).default(""),
  role: z.string().max(160).default(""),
  status: z.enum(["Applied", "Interview", "Follow-up Sent", "Offer", "Closed"]),
  contact: z.string().max(160).default(""),
  notes: z.string().max(4000).default(""),
  followUp: z.string().max(20).default(""),
  updatedAt: z.number(),
});

const Body = z.object({ items: z.array(Item).max(200) });
type Item = z.infer<typeof Item>;

const memory = new Map<string, Item[]>();

async function redis(command: string[]) {
  const url = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify(command),
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as { result?: unknown };
  return payload.result ?? null;
}

const key = (email: string) => "cvgulf:applications:" + email;

async function readItems(email: string) {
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

export async function applicationsRoute(request: Request) {
  const session = readSessionUser(request);
  if (!session) return json({ error: "Sign in to sync your applications.", code: "unauthorized" }, 401);
  const synced = platformStatus().storageConfigured;
  if (request.method === "GET" || request.method === "HEAD") return json({ items: await readItems(session.email), synced });
  if (request.method !== "PUT" && request.method !== "POST") return json({ error: "Method not allowed", code: "method" }, 405);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Request body must be JSON.", code: "invalid" }, 400);
  }
  const parsed = Body.safeParse(body);
  if (!parsed.success) return json({ error: "Your applications could not be saved.", code: "invalid" }, 400);
  memory.set(session.email, parsed.data.items);
  if (synced) await redis(["SET", key(session.email), JSON.stringify(parsed.data.items)]);
  return json({ items: parsed.data.items, synced });
}
