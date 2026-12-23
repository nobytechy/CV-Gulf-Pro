import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import {
  type Account,
  cookiePair,
  cookiesOf,
  hasVerifiedEntitlement,
  markAccountUnlockedByEmail,
  readCurrentUser,
  readSigned,
  readStored,
  revokeAccessByEmail,
  sign,
} from "./auth.js";
import { json } from "./http.js";
import { listPayments } from "./payments-paynow.js";
import { readSettings, saveSettings, TOOLS, type ToolId, type ToolMode } from "./settings.js";
import { platformStatus } from "./status.js";
import { clearHits, hitCount, overLimit, parseJson, redisStrict, StorageError, storageConfigured } from "./store.js";

const PIN_TRIES = 5;
const PIN_LOCK_SECONDS = 900;
const locked = async (email: string) => (await hitCount(`admin-pin:${email}`, PIN_LOCK_SECONDS)) >= PIN_TRIES;
const wrongPin = (email: string) => overLimit(`admin-pin:${email}`, PIN_TRIES, PIN_LOCK_SECONDS);
const rightPin = (email: string) => clearHits(`admin-pin:${email}`, PIN_LOCK_SECONDS);

/**
 * Admin panel API (/api/admin/*).
 * Access = signed in with an email listed in ADMIN_EMAILS + the admin PIN.
 * The PIN starts as 0000 and must be changed to a strong PIN on first use.
 */

const ADMIN_COOKIE = "cvgulf_admin";
const ADMIN_HOURS = 12;
const DEFAULT_PIN = "0000";
const PIN_KEY = "cvgulf:admin:pin";

type PinRecord = { salt: string; hash: string; changedAt: number; changedBy: string };
type AdminToken = { email: string; exp: number; pv: string };

let memoryPin: PinRecord | null = null;

function adminEmails() {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(/[,;\s]+/)
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

async function readPin(): Promise<PinRecord | null> {
  if (!storageConfigured()) return memoryPin;
  return parseJson<PinRecord>(await redisStrict(["GET", PIN_KEY]));
}

function pinVersion(pin: PinRecord | null) {
  return createHash("sha256").update(pin?.hash ?? "default").digest("base64url").slice(0, 10);
}

function pinMatches(input: string, pin: PinRecord | null) {
  if (!pin) {
    const a = Buffer.from(input);
    const b = Buffer.from(DEFAULT_PIN);
    return a.length === b.length && timingSafeEqual(a, b);
  }
  const next = scryptSync(input, pin.salt, 32);
  const prev = Buffer.from(pin.hash, "base64url");
  return next.length === prev.length && timingSafeEqual(next, prev);
}

/** Strong PIN: 6 to 12 digits, not one repeated digit, not a straight run up or down. */
export function pinProblem(pin: string): string | null {
  if (!/^\d{6,12}$/.test(pin)) return "Use 6 to 12 digits.";
  if (/^(\d)\1+$/.test(pin)) return "Do not repeat one digit.";
  const digits = [...pin].map(Number);
  const up = digits.every((digit, index) => index === 0 || digit === (digits[index - 1]! + 1) % 10);
  const down = digits.every((digit, index) => index === 0 || digit === (digits[index - 1]! + 9) % 10);
  if (up || down) return "Do not use a straight run like 123456.";
  return null;
}

async function audit(email: string, action: string, detail: unknown) {
  if (!storageConfigured()) return;
  await redisStrict(["LPUSH", "cvgulf:audit", JSON.stringify({ at: Date.now(), email, action, detail })]);
  await redisStrict(["LTRIM", "cvgulf:audit", 0, 499]);
}

function setAdminCookie(request: Request, email: string, pin: PinRecord | null, body: unknown) {
  const token: AdminToken = { email, exp: Date.now() + ADMIN_HOURS * 3600 * 1000, pv: pinVersion(pin) };
  const headers = new Headers({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  headers.append("set-cookie", cookiePair(ADMIN_COOKIE, sign(token), request, ADMIN_HOURS * 3600).replace("Path=/", "Path=/api/admin"));
  return new Response(JSON.stringify(body), { status: 200, headers });
}

/** Signed-in admin user (email allowed) — before the PIN check. */
async function adminUser(request: Request) {
  const user = await readCurrentUser(request);
  if (!user || !adminEmails().includes(user.email.toLowerCase())) return null;
  return user;
}

/** Fully authorised admin: allowed email + valid PIN cookie for the current PIN. */
async function adminSession(request: Request): Promise<{ email: string; mustChangePin: boolean } | null> {
  const user = await adminUser(request);
  if (!user) return null;
  const token = readSigned<AdminToken>(cookiesOf(request).get(ADMIN_COOKIE));
  if (!token || token.email !== user.email || token.exp < Date.now()) return null;
  const pin = await readPin();
  if (token.pv !== pinVersion(pin)) return null;
  return { email: user.email, mustChangePin: pin === null };
}

const SettingsInput = z.object({
  priceUsd: z.string().trim().max(10),
  priceLabel: z.string().trim().min(1).max(40),
  tools: z.record(z.enum(["free", "signin", "paid"])),
});

async function body(request: Request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export async function adminRoute(request: Request, action: string): Promise<Response> {
  try {
    return await handle(request, action);
  } catch (error) {
    if (error instanceof StorageError) return json({ error: error.message, code: "storage_unavailable" }, 503);
    console.error("Admin route failed", error instanceof Error ? error.message : "");
    return json({ error: "Something went wrong.", code: "upstream" }, 500);
  }
}

async function handle(request: Request, action: string): Promise<Response> {
  if (action === "login") {
    if (request.method !== "POST") return json({ error: "Method not allowed", code: "method" }, 405);
    if (adminEmails().length === 0) return json({ error: "No admin is set up yet. Add ADMIN_EMAILS on the server.", code: "not_configured" }, 503);
    const user = await adminUser(request);
    if (!user) return json({ error: "Sign in with an admin account first.", code: "forbidden" }, 403);
    // Only wrong PINs count towards the lock; a correct PIN resets the count.
    if (await locked(user.email)) {
      return json({ error: "Too many wrong PINs. Admin is locked for 15 minutes.", code: "rate_limit" }, 429);
    }
    const input = z.object({ pin: z.string().trim().max(12) }).safeParse(await body(request));
    const pin = await readPin();
    if (!input.success || !pinMatches(input.data.pin, pin)) {
      await wrongPin(user.email);
      return json({ error: "Wrong PIN.", code: "unauthorized" }, 401);
    }
    await rightPin(user.email);
    await audit(user.email, "login", {});
    return setAdminCookie(request, user.email, pin, { ok: true, mustChangePin: pin === null });
  }

  const session = await adminSession(request);
  if (!session) return json({ error: "Admin sign-in required.", code: "admin_required" }, 401);

  if (action === "logout") {
    const headers = new Headers({ "content-type": "application/json; charset=utf-8" });
    headers.append("set-cookie", cookiePair(ADMIN_COOKIE, "", request, 0).replace("Path=/", "Path=/api/admin"));
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
  }

  if (action === "pin") {
    if (request.method !== "POST") return json({ error: "Method not allowed", code: "method" }, 405);
    const input = z.object({ currentPin: z.string().trim().max(12), newPin: z.string().trim().max(12) }).safeParse(await body(request));
    if (!input.success) return json({ error: "Enter the current PIN and a new PIN.", code: "invalid" }, 400);
    if (await locked(session.email)) return json({ error: "Too many wrong PINs. Admin is locked for 15 minutes.", code: "rate_limit" }, 429);
    const current = await readPin();
    if (!pinMatches(input.data.currentPin, current)) {
      await wrongPin(session.email);
      return json({ error: "The current PIN is wrong.", code: "unauthorized" }, 401);
    }
    await rightPin(session.email);
    const problem = pinProblem(input.data.newPin);
    if (problem) return json({ error: problem, code: "invalid" }, 400);
    const salt = randomBytes(16).toString("base64url");
    const next: PinRecord = { salt, hash: scryptSync(input.data.newPin, salt, 32).toString("base64url"), changedAt: Date.now(), changedBy: session.email };
    if (storageConfigured()) await redisStrict(["SET", PIN_KEY, JSON.stringify(next)]);
    else memoryPin = next;
    await audit(session.email, "pin_changed", {});
    return setAdminCookie(request, session.email, next, { ok: true, mustChangePin: false });
  }

  if (action === "session") return json({ email: session.email, mustChangePin: session.mustChangePin });
  if (session.mustChangePin) return json({ error: "Set a new PIN first.", code: "pin_change_required" }, 403);

  if (action === "overview") {
    const settings = await readSettings(true);
    return json({
      status: {
        ...platformStatus(),
        emailConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
        cronSecretSet: Boolean(process.env.CRON_SECRET?.trim()),
        paynowUrlsSet: Boolean(process.env.PAYNOW_RESULT_URL?.trim() && process.env.PAYNOW_RETURN_URL?.trim()),
      },
      settings,
      tools: TOOLS.map(({ id, label }) => ({ id, label })),
    });
  }

  if (action === "settings") {
    if (request.method !== "PUT" && request.method !== "POST") return json({ error: "Method not allowed", code: "method" }, 405);
    const input = SettingsInput.safeParse(await body(request));
    if (!input.success) return json({ error: "Check the price and tool settings.", code: "invalid" }, 400);
    const current = await readSettings(true);
    const tools = { ...current.tools };
    for (const tool of TOOLS) {
      const mode = input.data.tools[tool.id] as ToolMode | undefined;
      if (mode) tools[tool.id as ToolId] = mode;
    }
    const saved = await saveSettings({ ...current, priceUsd: input.data.priceUsd, priceLabel: input.data.priceLabel, tools, updatedAt: Date.now(), updatedBy: session.email });
    await audit(session.email, "settings", { priceUsd: saved.priceUsd, priceLabel: saved.priceLabel, tools: saved.tools });
    return json({ settings: saved });
  }

  if (action === "customers") {
    const query = new URL(request.url).searchParams.get("q")?.trim().toLowerCase() ?? "";
    const emails = storageConfigured() ? ((await redisStrict(["SMEMBERS", "cvgulf:users"])) as string[] | null) ?? [] : [];
    const matched = emails.filter((email) => !query || email.includes(query)).slice(0, 200);
    const raw = matched.length ? ((await redisStrict(["MGET", ...matched.map((email) => `cvgulf:user:${email}`)])) as unknown[]) : [];
    const accounts = raw.map((item) => parseJson<Account>(item)).filter((item): item is Account => Boolean(item));
    const customers = await Promise.all(
      accounts.map(async (account) => ({
        email: account.email,
        name: account.name,
        createdAt: account.createdAt ?? null,
        unlocked: await hasVerifiedEntitlement(account.email),
        unlockedAt: account.unlockedAt ?? null,
        paymentReference: account.paymentReference ?? null,
        note: account.accessNote ?? null,
      })),
    );
    customers.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
    return json({ customers, total: emails.length });
  }

  if (action === "payments") {
    const payments = await listPayments(200);
    return json({
      payments: payments.map(({ pollUrl: _poll, ...rest }) => rest),
    });
  }

  if (action === "access") {
    if (request.method !== "POST") return json({ error: "Method not allowed", code: "method" }, 405);
    const input = z.object({ email: z.string().trim().email().max(160), action: z.enum(["unlock", "revoke"]) }).safeParse(await body(request));
    if (!input.success) return json({ error: "Give an email and an action.", code: "invalid" }, 400);
    const email = input.data.email.toLowerCase();
    if (!(await readStored(email)) && input.data.action === "revoke") return json({ error: "No account with that email.", code: "not_found" }, 404);
    if (input.data.action === "unlock") await markAccountUnlockedByEmail(email, `ADMIN-${Date.now()}`, `Unlocked by ${session.email}`);
    else await revokeAccessByEmail(email, `Revoked by ${session.email}`);
    await audit(session.email, `access_${input.data.action}`, { email });
    return json({ ok: true, email, unlocked: input.data.action === "unlock" });
  }

  if (action === "audit") {
    const raw = storageConfigured() ? ((await redisStrict(["LRANGE", "cvgulf:audit", 0, 99])) as unknown[] | null) ?? [] : [];
    return json({ entries: raw.map((item) => parseJson(item)).filter(Boolean) });
  }

  return json({ error: "Not found", code: "not_found" }, 404);
}
