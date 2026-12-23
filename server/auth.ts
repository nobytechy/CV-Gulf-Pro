import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { sendEmail } from "./email.js";
import { json } from "./http.js";
import { clearHits, clientIp, hitCount, isDeployed, overLimit, parseJson, redisStrict, StorageError, storageConfigured } from "./store.js";

const SESSION = "cvgulf_session";
const ACCOUNT = "cvgulf_account";
const MONTH = 60 * 60 * 24 * 30;
const RESET_TTL = 60 * 60;

export type Account = {
  id: string;
  email: string;
  name: string;
  salt: string;
  passwordHash: string;
  unlocked: boolean;
  paymentReference?: string;
  createdAt?: number;
  unlockedAt?: number;
  revokedAt?: number;
  accessNote?: string;
};

export type PublicUser = { id: string; email: string; name: string; unlocked: boolean };

type SessionToken = PublicUser & { exp?: number; pv?: string };

/**
 * Local-development store only. When Redis is configured it is never read,
 * so every server instance sees the same, current account (e.g. after a refund).
 */
const memory = new Map<string, Account>();
const memoryEntitlements = new Map<string, boolean>();

const SignupInput = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(72),
});

const LoginInput = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(72),
});

const ForgotInput = z.object({ email: z.string().trim().email().max(160) });
const ResetInput = z.object({ token: z.string().trim().min(20).max(100), password: z.string().min(8).max(72) });

function secret() {
  const value = process.env.SESSION_SECRET?.trim() || process.env.AUTH_SECRET?.trim();
  if (value && value.length >= 16) return value;
  // Never run a deployed site on a guessable secret: anyone could forge Lifetime Access.
  if (isDeployed()) {
    throw new Error("AUTH_SECRET is missing or shorter than 16 characters. Set it on the server.");
  }
  return "local-development-only-secret";
}

export function sign(payload: object) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const mac = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${mac}`;
}

export function readSigned<T>(token: string | undefined): T | null {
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

export function cookiesOf(request: Request) {
  const header = request.headers.get("cookie") ?? "";
  const out = new Map<string, string>();
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (!name || rest.length === 0) continue;
    try {
      out.set(name, decodeURIComponent(rest.join("=")));
    } catch {
      // ignore malformed cookie
    }
  }
  return out;
}

function hashPassword(password: string, salt = randomBytes(16).toString("base64url")) {
  return { salt, passwordHash: scryptSync(password, salt, 32).toString("base64url") };
}

function passwordMatches(password: string, account: Account) {
  if (!account.salt || !account.passwordHash) return false;
  const next = scryptSync(password, account.salt, 32);
  const prev = Buffer.from(account.passwordHash, "base64url");
  return next.length === prev.length && timingSafeEqual(next, prev);
}

/** Short fingerprint of the password hash: a password reset ends older sessions. */
function passwordVersion(account: Account) {
  return createHash("sha256").update(account.passwordHash || "none").digest("base64url").slice(0, 10);
}

function publicUser(account: Account): PublicUser {
  return { id: account.id, email: account.email, name: account.name, unlocked: account.unlocked };
}

export function cookiePair(name: string, value: string, request: Request, maxAge: number) {
  const secure = new URL(request.url).protocol === "https:";
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
}

function authResponse(request: Request, account: Account | null, status: number, body: unknown, clearSession = false) {
  const headers = new Headers({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  if (clearSession) {
    headers.append("set-cookie", cookiePair(SESSION, "", request, 0));
    headers.append("set-cookie", cookiePair(ACCOUNT, "", request, 0));
  }
  if (account) {
    const exp = Date.now() + MONTH * 1000;
    headers.append("set-cookie", cookiePair(SESSION, sign({ ...publicUser(account), exp, pv: passwordVersion(account) }), request, MONTH));
    if (storageConfigured()) {
      // Accounts live in Redis; never ship the password hash to the browser.
      headers.append("set-cookie", cookiePair(ACCOUNT, "", request, 0));
    } else {
      // Local development without Redis keeps the original cookie-backed account.
      headers.append("set-cookie", cookiePair(ACCOUNT, sign(account), request, MONTH));
    }
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function accountKey(email: string) {
  return `cvgulf:user:${email}`;
}

function entitlementKey(email: string) {
  return `cvgulf:entitlement:${email}`;
}

export async function readStored(email: string): Promise<Account | null> {
  const normalized = email.trim().toLowerCase();
  if (!storageConfigured()) return memory.get(normalized) ?? null;
  const account = parseJson<Account>(await redisStrict(["GET", accountKey(normalized)]));
  return account?.email ? account : null;
}

export async function saveStored(account: Account) {
  account.email = account.email.trim().toLowerCase();
  if (!storageConfigured()) {
    memory.set(account.email, account);
    return;
  }
  await redisStrict(["SET", accountKey(account.email), JSON.stringify(account)]);
  await redisStrict(["SADD", "cvgulf:users", account.email]);
}

/**
 * Called ONLY by a verified server-side payment (PayNow Paid, confirmed by polling)
 * or by an admin, to mark Lifetime Access on an email.
 */
export async function markAccountUnlockedByEmail(email: string, paymentReference: string, note?: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  const entitlement = { unlocked: true, paymentReference, unlockedAt: Date.now(), note };
  if (storageConfigured()) {
    await redisStrict(["SET", entitlementKey(normalized), JSON.stringify(entitlement)]);
  } else {
    memoryEntitlements.set(normalized, true);
  }
  const existing = await readStored(normalized);
  if (existing) {
    existing.unlocked = true;
    existing.paymentReference = paymentReference;
    existing.unlockedAt = entitlement.unlockedAt;
    existing.revokedAt = undefined;
    existing.accessNote = note;
    await saveStored(existing);
  }
  return true;
}

/** Removes Lifetime Access after a refund, dispute or admin action. */
export async function revokeAccessByEmail(email: string, reason: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  if (storageConfigured()) {
    await redisStrict(["DEL", entitlementKey(normalized)]);
  } else {
    memoryEntitlements.delete(normalized);
  }
  const existing = await readStored(normalized);
  if (existing) {
    existing.unlocked = false;
    existing.revokedAt = Date.now();
    existing.accessNote = reason;
    await saveStored(existing);
  }
  return true;
}

export async function hasVerifiedEntitlement(email: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  if (!storageConfigured()) return memoryEntitlements.get(normalized) === true || memory.get(normalized)?.unlocked === true;
  const parsed = parseJson<{ unlocked?: boolean }>(await redisStrict(["GET", entitlementKey(normalized)]));
  return parsed?.unlocked === true;
}

export function readSessionUser(request: Request) {
  return sessionUser(request);
}

/**
 * Signed-in user with the current Lifetime flag. With Redis configured the
 * server-side entitlement is the only source of truth; cookies are ignored for it.
 */
export async function readCurrentUser(request: Request): Promise<PublicUser | null> {
  const session = sessionToken(request);
  if (!session) return null;
  const user: PublicUser = { id: session.id, email: session.email, name: session.name, unlocked: false };
  if (storageConfigured()) {
    const stored = await readStored(session.email);
    if (!stored) return null;
    if (session.pv && session.pv !== passwordVersion(stored)) return null;
    return { ...publicUser(stored), unlocked: await hasVerifiedEntitlement(session.email) };
  }
  const stored = (await readStored(session.email)) ?? accountFromCookie(request, session.email);
  const entitled = await hasVerifiedEntitlement(session.email);
  return stored
    ? { ...publicUser(stored), unlocked: stored.unlocked || entitled || Boolean(session.unlocked) }
    : { ...user, unlocked: Boolean(session.unlocked) || entitled };
}

function sessionToken(request: Request): SessionToken | null {
  const token = cookiesOf(request).get(SESSION);
  const session = readSigned<SessionToken>(token);
  if (!session?.email || !session.exp || session.exp < Date.now()) return null;
  return session;
}

function sessionUser(request: Request): PublicUser | null {
  const session = sessionToken(request);
  if (!session) return null;
  return { id: session.id, email: session.email, name: session.name, unlocked: Boolean(session.unlocked) };
}

function accountFromCookie(request: Request, email: string) {
  const cookie = readSigned<Account>(cookiesOf(request).get(ACCOUNT));
  if (cookie?.email === email && cookie.passwordHash && cookie.salt) {
    memory.set(email, cookie);
    return cookie;
  }
  return null;
}

async function readAccount(request: Request, email: string) {
  const stored = await readStored(email);
  if (stored) return stored;
  if (storageConfigured()) return null;
  return accountFromCookie(request, email);
}

async function bodyOf(request: Request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function appOrigin(request: Request) {
  const configured = process.env.APP_URL?.trim().replace(/\/$/, "");
  return configured || new URL(request.url).origin;
}

export type AuthAction = "signup" | "login" | "logout" | "me" | "unlock" | "forgot" | "reset";

export async function authRoute(request: Request, action: AuthAction): Promise<Response> {
  try {
    return await handleAuth(request, action);
  } catch (error) {
    if (error instanceof StorageError) return json({ error: error.message, code: "storage_unavailable" }, 503);
    console.error("Auth route failed", error instanceof Error ? error.message : "");
    return json({ error: "Something went wrong. Please try again.", code: "upstream" }, 500);
  }
}

async function handleAuth(request: Request, action: AuthAction): Promise<Response> {
  if (action === "me") {
    if (request.method !== "GET" && request.method !== "HEAD") return json({ error: "Method not allowed", code: "method" }, 405);
    return json({ user: await readCurrentUser(request) });
  }
  if (request.method !== "POST") return json({ error: "Method not allowed", code: "method" }, 405);
  if (action === "logout") return authResponse(request, null, 200, { user: null }, true);

  if (action === "unlock") {
    const user = await readCurrentUser(request);
    if (!user) return json({ error: "Sign in so lifetime access can be verified on your account.", code: "unauthorized" }, 401);
    if (user.unlocked) {
      const account = await readAccount(request, user.email);
      if (account) {
        account.unlocked = true;
        return authResponse(request, account, 200, { user: publicUser(account), payment: "verified" });
      }
      return json({ user, payment: "verified" });
    }
    // Unverified unlocks only for local development (never set ALLOW_DEMO_UNLOCK on Vercel).
    if (process.env.ALLOW_DEMO_UNLOCK !== "true" || isDeployed()) {
      return json(
        { error: "Payment verification is required to unlock Lifetime Access. Complete PayNow checkout to activate your account.", code: "payment_required" },
        402,
      );
    }
    const account = await readAccount(request, user.email);
    if (!account?.passwordHash) return json({ error: "Sign in again so we can save lifetime access on your account.", code: "unauthorized" }, 401);
    await markAccountUnlockedByEmail(account.email, "demo", "local demo unlock");
    account.unlocked = true;
    return authResponse(request, account, 200, { user: publicUser(account), payment: "demo" });
  }

  const ip = clientIp(request);
  const raw = await bodyOf(request);

  if (action === "forgot") {
    const parsed = ForgotInput.safeParse(raw);
    const done = json({ ok: true, message: "If that email has an account, a reset link is on its way. Check your inbox and spam folder." });
    if (!parsed.success) return json({ error: "Enter a valid email address.", code: "invalid" }, 400);
    const email = parsed.data.email.toLowerCase();
    if ((await overLimit(`forgot-ip:${ip}`, 10, 3600)) || (await overLimit(`forgot:${email}`, 3, 3600))) {
      return json({ error: "Too many reset requests. Please wait an hour and try again.", code: "rate_limit" }, 429);
    }
    const account = await readStored(email);
    if (!account) return done;
    const token = randomBytes(24).toString("base64url");
    if (storageConfigured()) {
      await redisStrict(["SET", `cvgulf:reset:${token}`, email, "EX", RESET_TTL]);
    } else {
      resetTokens.set(token, { email, exp: Date.now() + RESET_TTL * 1000 });
    }
    const link = `${appOrigin(request)}/reset-password?token=${encodeURIComponent(token)}`;
    await sendEmail({
      to: email,
      subject: "Reset your CV Gulf Pro password",
      text: `Hello ${account.name},\n\nUse this link to set a new password. It works once and expires in 1 hour:\n\n${link}\n\nIf you did not ask for this, ignore this email.\n\nCV Gulf Pro`,
    });
    return done;
  }

  if (action === "reset") {
    const parsed = ResetInput.safeParse(raw);
    if (!parsed.success) return json({ error: "Use a password of at least 8 characters.", code: "invalid" }, 400);
    if (await overLimit(`reset-ip:${ip}`, 20, 3600)) return json({ error: "Too many attempts. Please wait and try again.", code: "rate_limit" }, 429);
    let email: string | null = null;
    if (storageConfigured()) {
      const value = await redisStrict(["GET", `cvgulf:reset:${parsed.data.token}`]);
      if (typeof value === "string") email = value;
      await redisStrict(["DEL", `cvgulf:reset:${parsed.data.token}`]);
    } else {
      const entry = resetTokens.get(parsed.data.token);
      resetTokens.delete(parsed.data.token);
      if (entry && entry.exp > Date.now()) email = entry.email;
    }
    const account = email ? await readStored(email) : null;
    if (!account) return json({ error: "This reset link has expired or was already used. Request a new one.", code: "invalid" }, 400);
    Object.assign(account, hashPassword(parsed.data.password));
    await saveStored(account);
    account.unlocked = await hasVerifiedEntitlement(account.email);
    return authResponse(request, account, 200, { user: publicUser(account) });
  }

  if (action === "signup") {
    if (await overLimit(`signup-ip:${ip}`, 10, 3600)) return json({ error: "Too many sign-ups from this network. Please try again later.", code: "rate_limit" }, 429);
    const parsed = SignupInput.safeParse(raw);
    if (!parsed.success) return json({ error: "Use your name, a valid email, and a password of at least 8 characters.", code: "invalid" }, 400);
    const email = parsed.data.email.toLowerCase();
    if (await readAccount(request, email)) return json({ error: "Could not create an account with that email. Try logging in, or reset your password.", code: "invalid" }, 409);
    const { salt, passwordHash } = hashPassword(parsed.data.password);
    const entitled = await hasVerifiedEntitlement(email);
    const account: Account = { id: randomBytes(12).toString("base64url"), email, name: parsed.data.name, salt, passwordHash, unlocked: entitled, createdAt: Date.now() };
    await saveStored(account);
    return authResponse(request, account, 201, { user: publicUser(account) });
  }

  const parsed = LoginInput.safeParse(raw);
  if (!parsed.success) return json({ error: "Check the email and password.", code: "invalid" }, 400);
  const email = parsed.data.email.toLowerCase();
  // Only failed sign-ins count towards the per-account lock; a correct password resets it.
  if ((await overLimit(`login-ip:${ip}`, 30, 600)) || (await hitCount(`login:${email}`, 600)) >= 10) {
    return json({ error: "Too many sign-in attempts. Please wait 10 minutes, or reset your password.", code: "rate_limit" }, 429);
  }
  const account = await readAccount(request, email);
  if (!account || !passwordMatches(parsed.data.password, account)) {
    await overLimit(`login:${email}`, 10, 600);
    return json({ error: "That email and password do not match an account.", code: "unauthorized" }, 401);
  }
  await clearHits(`login:${email}`, 600);
  account.unlocked = await hasVerifiedEntitlement(email) || (!storageConfigured() && account.unlocked);
  return authResponse(request, account, 200, { user: publicUser(account) });
}

const resetTokens = new Map<string, { email: string; exp: number }>();
