import { readCurrentUser } from "./auth.js";
import { json } from "./http.js";
import { parseJson, redisStrict, StorageError } from "./store.js";

/**
 * Admin-controlled settings: the price and whether each tool is
 * Free (anyone), Sign-in (any signed-in account) or Paid (Lifetime Access).
 * Stored in Redis under one key so a change applies everywhere without a redeploy.
 */

export type ToolMode = "free" | "signin" | "paid";

export const TOOLS = [
  { id: "cv_download", label: "CV downloads (PDF and Word)", default: "paid" },
  { id: "mock_interview", label: "Live mock interview", default: "paid" },
  { id: "cv_ai", label: "CV writing assistant (draft, rewrite, skills, translate, insights)", default: "free" },
  { id: "ats_match", label: "ATS match against a job description", default: "free" },
  { id: "cv_upload", label: "CV upload and import", default: "free" },
  { id: "cover_letter", label: "Cover letter writer", default: "free" },
  { id: "resignation", label: "Resignation letter writer", default: "free" },
  { id: "job_search", label: "Live UAE job search and matching", default: "free" },
  { id: "networking_events", label: "Networking event search", default: "signin" },
  { id: "whatsapp_alerts", label: "WhatsApp job alerts (sign-in always required)", default: "signin" },
] as const satisfies readonly { id: string; label: string; default: ToolMode }[];

export type ToolId = (typeof TOOLS)[number]["id"];

export type Settings = {
  priceUsd: string;
  priceLabel: string;
  tools: Record<ToolId, ToolMode>;
  updatedAt?: number;
  updatedBy?: string;
};

const KEY = "cvgulf:settings";
const CACHE_MS = 30_000;
let cache: { value: Settings; at: number } | null = null;
let memorySettings: Settings | null = null;

export function normalisePrice(value: string | undefined) {
  const amount = Number.parseFloat(String(value ?? "").replace(/[^\d.]/g, ""));
  if (!Number.isFinite(amount) || amount < 1 || amount > 1000) return null;
  return amount.toFixed(2);
}

export function defaultSettings(): Settings {
  const tools = Object.fromEntries(TOOLS.map((tool) => [tool.id, tool.default])) as Record<ToolId, ToolMode>;
  return {
    priceUsd: normalisePrice(process.env.PAYNOW_AMOUNT) ?? "13.50",
    priceLabel: process.env.PRICE_LABEL?.trim() || "49 AED",
    tools,
  };
}

function merge(stored: Partial<Settings> | null): Settings {
  const base = defaultSettings();
  if (!stored) return base;
  const tools = { ...base.tools };
  for (const tool of TOOLS) {
    const mode = stored.tools?.[tool.id];
    if (mode === "free" || mode === "signin" || mode === "paid") tools[tool.id] = mode;
  }
  return {
    priceUsd: normalisePrice(stored.priceUsd) ?? base.priceUsd,
    priceLabel: stored.priceLabel?.trim().slice(0, 40) || base.priceLabel,
    tools,
    updatedAt: stored.updatedAt,
    updatedBy: stored.updatedBy,
  };
}

export async function readSettings(fresh = false): Promise<Settings> {
  if (!fresh && cache && Date.now() - cache.at < CACHE_MS) return cache.value;
  try {
    const raw = await redisStrict(["GET", KEY]);
    const value = raw === null ? merge(memorySettings) : merge(parseJson<Partial<Settings>>(raw));
    cache = { value, at: Date.now() };
    return value;
  } catch (error) {
    if (!(error instanceof StorageError)) throw error;
    if (cache) return cache.value;
    // Fail closed: with no settings available, nothing paid is given away.
    const closed = defaultSettings();
    for (const tool of TOOLS) closed.tools[tool.id] = "paid";
    return closed;
  }
}

export async function saveSettings(next: Settings) {
  const value = merge(next);
  memorySettings = value;
  await redisStrict(["SET", KEY, JSON.stringify(value)]);
  cache = { value, at: Date.now() };
  return value;
}

/** Public view for the browser: price and modes only. */
export async function publicSettingsRoute(request: Request) {
  if (request.method !== "GET" && request.method !== "HEAD") return json({ error: "Method not allowed", code: "method" }, 405);
  const settings = await readSettings();
  return json({ priceUsd: settings.priceUsd, priceLabel: settings.priceLabel, tools: settings.tools });
}

/**
 * Server-side gate. Returns a ready 401/402 response when the caller may not
 * use the tool, or null when they may.
 */
export async function checkTool(request: Request, tool: ToolId): Promise<Response | null> {
  const settings = await readSettings();
  const mode = settings.tools[tool];
  if (mode === "free") return null;
  const user = await readCurrentUser(request);
  if (!user) {
    return json({ error: "Please sign in or create a free account to use this tool.", code: "login_required" }, 401);
  }
  if (mode === "paid" && !user.unlocked) {
    return json(
      {
        error: `This tool is part of Lifetime Access. Unlock it once for ${settings.priceLabel} (about $${settings.priceUsd}).`,
        code: "payment_required",
      },
      402,
    );
  }
  return null;
}

/** Maps API paths to the tool switch that controls them. */
export function toolForPath(pathname: string): ToolId | null {
  if (["/api/cv/draft", "/api/cv/summary", "/api/cv/bullets", "/api/cv/skills", "/api/cv/translate", "/api/cv/insights"].includes(pathname)) {
    return "cv_ai";
  }
  if (pathname === "/api/cv/match") return "ats_match";
  if (pathname === "/api/cv/parse") return "cv_upload";
  if (pathname === "/api/cv/cover-letter") return "cover_letter";
  if (pathname === "/api/cv/resignation") return "resignation";
  if (pathname === "/api/jobs/search" || pathname === "/api/jobs/match") return "job_search";
  if (pathname === "/api/networking-events") return "networking_events";
  if (pathname === "/api/mock-interview") return "mock_interview";
  if (pathname === "/api/alerts/whatsapp") return "whatsapp_alerts";
  return null;
}
