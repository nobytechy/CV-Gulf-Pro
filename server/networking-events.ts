import { z } from "zod";
import { readSessionUser } from "./auth.js";
import { json } from "./http.js";

const Body = z.object({
  city: z.string().trim().min(2).max(60),
  industry: z.string().trim().max(80).default(""),
});

export type NetworkingEvent = { title: string; url: string; host: string; snippet: string };

const hits = new Map<string, number[]>();

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

const eventSignal = /event|meetup|summit|conference|forum|networking|expo|workshop|mixer|webinar|gathering|week|breakfast|connect/i;

export async function networkingEventsRoute(request: Request) {
  if (request.method !== "POST") return json({ error: "Method not allowed", code: "method" }, 405);
  const session = readSessionUser(request);
  if (!session) return json({ error: "Sign in for free to search networking events.", code: "unauthorized" }, 401);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Request body must be JSON.", code: "invalid" }, 400);
  }
  const parsed = Body.safeParse(body);
  if (!parsed.success) return json({ error: "Add a city to search.", code: "invalid" }, 400);
  const now = Date.now();
  const recent = (hits.get(session.email) ?? []).filter((stamp) => now - stamp < 10 * 60 * 1000);
  if (recent.length >= 20) return json({ error: "Too many searches. Please wait a few minutes.", code: "rate_limit" }, 429);
  recent.push(now);
  hits.set(session.email, recent);

  const key = process.env.FIRECRAWL_API_KEY?.trim();
  if (!key) return json({ configured: false, events: [], notice: "Event search is not available right now. Try again later." });
  const { city, industry } = parsed.data;
  const year = new Date().getFullYear();
  const topic = industry ? industry + " " : "";
  const queries = [
    topic + "networking event " + city + " " + year,
    topic + "professional meetup OR conference " + city + " upcoming",
  ];
  const results = await Promise.all(queries.map(async (query) => {
    try {
      const response = await fetch("https://api.firecrawl.dev/v2/search", {
        method: "POST",
        headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
        body: JSON.stringify({ query, limit: 8 }),
        signal: AbortSignal.timeout(25_000),
      });
      if (!response.ok) return [] as { url?: string; title?: string; description?: string }[];
      const payload = (await response.json()) as { data?: { url?: string; title?: string; description?: string }[] | { web?: { url?: string; title?: string; description?: string }[] } };
      return Array.isArray(payload.data) ? payload.data : (payload.data?.web ?? []);
    } catch {
      return [] as { url?: string; title?: string; description?: string }[];
    }
  }));
  const seen = new Set<string>();
  const list: NetworkingEvent[] = [];
  for (const row of results.flat()) {
    const url = row.url?.trim();
    const title = row.title?.trim();
    if (!url || !title || seen.has(url) || !/^https:\/\//.test(url)) continue;
    const snippet = (row.description ?? "").trim();
    if (!eventSignal.test(title + " " + snippet + " " + url)) continue;
    seen.add(url);
    list.push({ title: title.slice(0, 160), url, host: hostOf(url), snippet: snippet.slice(0, 280) });
    if (list.length >= 12) break;
  }
  return json({ configured: true, events: list, notice: list.length ? "" : "No public event pages matched this search. Try a nearby city or a broader industry." });
}
