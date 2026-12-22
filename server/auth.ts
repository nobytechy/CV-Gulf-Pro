import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { json } from "./http.js";
import { platformStatus } from "./status.js";

const SESSION = "cvgulf_session";
const ACCOUNT = "cvgulf_account";
const MONTH = 60 * 60 * 24 * 30;

export type Account = {
  id: string;
  email: string;
  name: string;
  salt: string;
  passwordHash: string;
  unlocked: boolean;
  paymentReference?: string;
};

export type PublicUser = { id: string; email: string; name: string; unlocked: boolean };

const memory = new Map<string, Account>();

const SignupInput = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(72),
});

const LoginInput = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(72),
});

function secret() {
  return process.env.SESSION_SECRET?.trim() || process.env.AUTH_SECRET?.trim() || "cv-gulf-preview-auth-secret";
}

function sign(payload: object) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const mac = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${mac}`;
}

function readSigned<T>(token: string | undefined): T | null {
  if (!token) return null;
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const expected = createHmac("sha256", secret()).update(body).digest("base64url");
  const left = Buffer.from(mac);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

function cookiesOf(request: Request) {
  const header = request.headers.get("cookie") ?? "";
  const out = new Map<string, string>();
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (!name || rest.length === 0) continue;
    out.set(name, decodeURIComponent(rest.join("=")));
  }
  return out;
}

function hashPassword(password: string, salt = randomBytes(16).toString("base64url")) {
  return { salt, passwordHash: scryptSync(password, salt, 32).toString("base64url") };
}

function passwordMatches(password: string, account: Account) {
  const next = scryptSync(password, account.salt, 32);
  const prev = Buffer.from(account.passwordHash, "base64url");
  return next.length === prev.length && timingSafeEqual(next, prev);
}

function publicUser(account: Account): PublicUser {
  return { id: account.id, email: account.email, name: account.name, unlocked: account.unlocked };
}

function cookiePair(name: string, value: string, request: Request, maxAge: number) {
  const secure = new URL(request.url).protocol === "https:";
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
}

function authResponse(request: Request, account: Account | null, status: number, body: unknown, clearSession = false) {
  const headers = new Headers({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  if (clearSession) headers.append("set-cookie", cookiePair(SESSION, "", request, 0));
  if (account) {
    const exp = Date.now() + MONTH * 1000;
    headers.append("set-cookie", cookiePair(SESSION, sign({ ...publicUser(account), exp }), request, MONTH));
    headers.append("set-cookie", cookiePair(ACCOUNT, sign(account), request, MONTH));
  }
  return new Response(JSON.stringify(body), { status, headers });
}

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

function accountKey(email: string) {
  return `cvgulf:user:${email}`;
}

async function readStored(email: string) {
  const local = memory.get(email);
  if (local) return local;
  const raw = await redis(["GET", accountKey(email)]);
  if (typeof raw !== "string" || !raw) return null;
  try {
    const account = JSON.parse(raw) as Account;
    if (account.email) memory.set(account.email, account);
    return account;
  } catch {
    return null;
  }
}

async function saveStored(account: Account) {
  memory.set(account.email, account);
  if (platformStatus().storageConfigured) await redis(["SET", accountKey(account.email), JSON.stringify(account)]);
}

/**
 * Called ONLY by a verified server-side payment webhook (e.g. PayNow Paid callback)
 * to permanently mark a user's account as Lifetime Access unlocked.
 */
export async function markAccountUnlockedByEmail(email: string, paymentReference: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  const existing = await readStored(normalized);
  if (existing) {
    existing.unlocked = true;
    existing.paymentReference = paymentReference;
    await saveStored(existing);
    return true;
  }
  // Store unlock entitlement even if user record is on another cold instance
  if (platformStatus().storageConfigured) {
    await redis(["SET", `cvgulf:entitlement:${normalized}`, JSON.stringify({ unlocked: true, paymentReference, unlockedAt: Date.now() })]);
  }
  return true;
}

export async function hasVerifiedEntitlement(email: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  const stored = await readStored(normalized);
  if (stored?.unlocked) return true;
  if (platformStatus().storageConfigured) {
    const raw = await redis(["GET", `cvgulf:entitlement:${normalized}`]);
    if (typeof raw === "string" && raw) {
      try {
        const parsed = JSON.parse(raw) as { unlocked?: boolean };
        if (parsed.unlocked) return true;
      } catch {
        // ignore
      }
    }
  }
  return false;
}

export function readSessionUser(request: Request) {
  return sessionUser(request);
}

/** Signed-in user with the stored lifetime flag, matching GET /api/auth/me. */
export async function readCurrentUser(request: Request): Promise<PublicUser | null> {
  const session = sessionUser(request);
  if (!session) return null;
  const stored = await readAccount(request, session.email);
  const entitled = await hasVerifiedEntitlement(session.email);
  return stored
    ? { ...publicUser(stored), unlocked: stored.unlocked || entitled || session.unlocked }
    : { ...session, unlocked: session.unlocked || entitled };
}

function sessionUser(request: Request): PublicUser | null {
  const token = cookiesOf(request).get(SESSION);
  const session = readSigned<PublicUser & { exp?: number }>(token);
  if (!session?.email || !session.exp || session.exp < Date.now()) return null;
  return { id: session.id, email: session.email, name: session.name, unlocked: Boolean(session.unlocked) };
}

function accountFromCookie(request: Request) {
  return readSigned<Account>(cookiesOf(request).get(ACCOUNT));
}

async function readAccount(request: Request, email: string) {
  const stored = await readStored(email);
  if (stored) return stored;
  const cookie = accountFromCookie(request);
  if (cookie?.email === email && cookie.passwordHash && cookie.salt) {
    memory.set(email, cookie);
    return cookie;
  }
  return null;
}

async function bodyOf(request: Request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export async function authRoute(request: Request, action: "signup" | "login" | "logout" | "me" | "unlock") {
  if (action === "me") {
    if (request.method !== "GET" && request.method !== "HEAD") return json({ error: "Method not allowed", code: "method" }, 405);
    const session = sessionUser(request);
    if (!session) return json({ user: null });
    const stored = await readAccount(request, session.email);
    const entitled = await hasVerifiedEntitlement(session.email);
    const user = stored
      ? { ...publicUser(stored), unlocked: stored.unlocked || entitled || session.unlocked }
      : { ...session, unlocked: session.unlocked || entitled };
    return json({ user });
  }
  if (request.method !== "POST") return json({ error: "Method not allowed", code: "method" }, 405);
  if (action === "logout") return authResponse(request, null, 200, { user: null }, true);

  if (action === "unlock") {
    const session = sessionUser(request);
    if (!session) return json({ error: "Sign in so lifetime access can be verified on your account.", code: "unauthorized" }, 401);

    // Check if account already has a verified server-side payment entitlement
    const entitled = await hasVerifiedEntitlement(session.email);
    if (entitled) {
      const account = (await readAccount(request, session.email)) ?? { ...session, salt: "", passwordHash: "", unlocked: true };
      account.unlocked = true;
      await saveStored(account);
      return authResponse(request, account, 200, { user: publicUser(account), payment: "verified" });
    }

    // Strictly block unverified unlocks in production! Only allow when ALLOW_DEMO_UNLOCK=true (local dev only).
    if (process.env.ALLOW_DEMO_UNLOCK !== "true") {
      return json(
        {
          error: "Payment verification is required to unlock 49 AED Lifetime Access. Complete PayNow checkout to activate your account.",
          code: "payment_required",
        },
        402,
      );
    }

    const account = (await readAccount(request, session.email)) ?? { ...session, salt: "", passwordHash: "", unlocked: false };
    if (!account.passwordHash) return json({ error: "Sign in again so we can save lifetime access on your account.", code: "unauthorized" }, 401);
    account.unlocked = true;
    await saveStored(account);
    return authResponse(request, account, 200, { user: publicUser(account), payment: "demo" });
  }

  const raw = await bodyOf(request);
  if (action === "signup") {
    const parsed = SignupInput.safeParse(raw);
    if (!parsed.success) return json({ error: "Use your name, a valid email, and a password of at least 8 characters.", code: "invalid" }, 400);
    const email = parsed.data.email.toLowerCase();
    if (await readAccount(request, email)) return json({ error: "An account with that email already exists. Log in instead.", code: "invalid" }, 409);
    const { salt, passwordHash } = hashPassword(parsed.data.password);
    const entitled = await hasVerifiedEntitlement(email);
    const account: Account = { id: randomBytes(12).toString("base64url"), email, name: parsed.data.name, salt, passwordHash, unlocked: entitled };
    await saveStored(account);
    return authResponse(request, account, 201, { user: publicUser(account) });
  }

  const parsed = LoginInput.safeParse(raw);
  if (!parsed.success) return json({ error: "Check the email and password.", code: "invalid" }, 400);
  const email = parsed.data.email.toLowerCase();
  const account = await readAccount(request, email);
  if (!account || !passwordMatches(parsed.data.password, account)) {
    return json({ error: "That email and password do not match an account.", code: "unauthorized" }, 401);
  }
  const entitled = await hasVerifiedEntitlement(email);
  if (entitled && !account.unlocked) {
    account.unlocked = true;
    await saveStored(account);
  }
  return authResponse(request, account, 200, { user: publicUser(account) });
}
