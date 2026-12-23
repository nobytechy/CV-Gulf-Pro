import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { markAccountUnlockedByEmail, readCurrentUser, revokeAccessByEmail } from "./auth.js";
import { json } from "./http.js";
import { readSettings } from "./settings.js";
import { parseJson, redisStrict, StorageError, storageConfigured } from "./store.js";

/**
 * PayNow (Zimbabwe) hosted checkout.
 * Docs: https://developers.paynow.co.zw/docs/paynow/quickstart/
 *
 * Flow: initiate (server) -> customer pays on PayNow -> PayNow posts status to
 * the result URL (webhook) -> we verify the hash, confirm by polling PayNow,
 * check reference and amount, then unlock. The return page also polls, so a
 * slow or lost webhook never leaves a paying customer locked out.
 */

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded" | "disputed";

export type PendingPayment = {
  reference: string;
  email: string;
  amount: string;
  currency: "USD";
  status: PaymentStatus;
  createdAt: number;
  pollUrl?: string;
  paynowReference?: string;
  paynowStatus?: string;
  paidAt?: number;
  updatedAt?: number;
};

const memoryPayments = new Map<string, PendingPayment>();
const PAYMENT_TTL = 60 * 60 * 24 * 400;

export async function savePayment(record: PendingPayment) {
  record.updatedAt = Date.now();
  if (!storageConfigured()) {
    memoryPayments.set(record.reference, record);
    return;
  }
  await redisStrict(["SET", `cvgulf:paynow:${record.reference}`, JSON.stringify(record), "EX", PAYMENT_TTL]);
}

export async function loadPayment(reference: string): Promise<PendingPayment | null> {
  if (!/^CVGP-[\w-]{4,60}$/.test(reference)) return null;
  if (!storageConfigured()) return memoryPayments.get(reference) ?? null;
  return parseJson<PendingPayment>(await redisStrict(["GET", `cvgulf:paynow:${reference}`]));
}

async function indexPayment(record: PendingPayment) {
  if (!storageConfigured()) return;
  await redisStrict(["ZADD", "cvgulf:payments", record.createdAt, record.reference]);
  await redisStrict(["SADD", `cvgulf:payments-by:${record.email}`, record.reference]);
}

export async function listPayments(limit = 100): Promise<PendingPayment[]> {
  if (!storageConfigured()) return [...memoryPayments.values()].sort((a, b) => b.createdAt - a.createdAt).slice(0, limit);
  const refs = await redisStrict(["ZRANGE", "cvgulf:payments", 0, limit - 1, "REV"]);
  if (!Array.isArray(refs) || refs.length === 0) return [];
  const raw = await redisStrict(["MGET", ...refs.map((ref) => `cvgulf:paynow:${ref}`)]);
  return (Array.isArray(raw) ? raw : []).map((item) => parseJson<PendingPayment>(item)).filter((item): item is PendingPayment => Boolean(item));
}

/** PayNow SHA-512: values in message order (decoded), without `hash`, then the integration key; uppercase hex. */
export function computePaynowHash(fields: Record<string, string>, integrationKey: string): string {
  let concat = "";
  for (const [k, v] of Object.entries(fields)) {
    if (k.toLowerCase() === "hash") continue;
    concat += v;
  }
  concat += integrationKey;
  return createHash("sha512").update(concat, "utf8").digest("hex").toUpperCase();
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a.trim().toUpperCase());
  const right = Buffer.from(b.trim().toUpperCase());
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Parses a PayNow url-encoded message, keeping field order (needed for the hash). */
export function parsePaynowMessage(text: string): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const [key, value] of new URLSearchParams(text.trim())) fields[key.toLowerCase()] = value;
  return fields;
}

export function verifyPaynowMessage(fields: Record<string, string>, integrationKey: string) {
  if (!fields.hash) return false;
  return safeEqual(fields.hash, computePaynowHash(fields, integrationKey));
}

function sameAmount(a: string | undefined, b: string | undefined) {
  const left = Number.parseFloat(a ?? "");
  const right = Number.parseFloat(b ?? "");
  return Number.isFinite(left) && Number.isFinite(right) && Math.round(left * 100) === Math.round(right * 100);
}

function credentials() {
  const integrationId = process.env.PAYNOW_INTEGRATION_ID?.trim();
  const integrationKey = process.env.PAYNOW_INTEGRATION_KEY?.trim();
  return integrationId && integrationKey ? { integrationId, integrationKey } : null;
}

function withReference(url: string, reference: string) {
  try {
    const parsed = new URL(url);
    parsed.searchParams.set("ref", reference);
    return parsed.toString();
  } catch {
    return url;
  }
}

/** Asks PayNow for the current status (empty POST to the poll URL) and verifies the reply. */
export async function pollPaynow(pollUrl: string, integrationKey: string): Promise<Record<string, string> | null> {
  let host = "";
  try {
    host = new URL(pollUrl).hostname;
  } catch {
    return null;
  }
  if (!/(^|\.)paynow\.co\.zw$/i.test(host) && !process.env.PAYNOW_ALLOW_ANY_POLL_HOST) return null;
  try {
    const response = await fetch(pollUrl, { method: "POST", signal: AbortSignal.timeout(10_000) });
    const fields = parsePaynowMessage(await response.text());
    return verifyPaynowMessage(fields, integrationKey) ? fields : null;
  } catch {
    return null;
  }
}

/**
 * Applies a verified PayNow status to our record. Used by the webhook and the
 * return-page check. Returns the record's new status.
 */
export async function applyPaynowStatus(record: PendingPayment, fields: Record<string, string>): Promise<PaymentStatus> {
  const status = (fields.status ?? "").trim().toLowerCase();
  if ((fields.reference ?? "").trim() !== record.reference) return record.status;
  record.paynowStatus = fields.status;
  if (fields.paynowreference) record.paynowReference = fields.paynowreference;
  if (fields.pollurl && !record.pollUrl) record.pollUrl = fields.pollurl;

  if (status === "paid" || status === "awaiting delivery" || status === "delivered") {
    if (!sameAmount(fields.amount, record.amount)) {
      console.error("PayNow amount mismatch", record.reference, fields.amount, record.amount);
      await savePayment(record);
      return record.status;
    }
    if (record.status !== "paid") {
      record.status = "paid";
      record.paidAt = Date.now();
      await savePayment(record);
      await markAccountUnlockedByEmail(record.email, record.reference);
    }
    return record.status;
  }
  if (status === "refunded" || status === "disputed") {
    const wasPaid = record.status === "paid";
    record.status = status;
    await savePayment(record);
    if (wasPaid) await revokeAccessByEmail(record.email, `PayNow ${status} (${record.reference})`);
    return record.status;
  }
  if ((status === "cancelled" || status === "failed") && record.status === "pending") {
    record.status = "failed";
    await savePayment(record);
  }
  if (status !== "cancelled" && status !== "failed") await savePayment(record);
  return record.status;
}

function storageError(error: unknown) {
  if (error instanceof StorageError) return json({ error: error.message, code: "storage_unavailable" }, 503);
  throw error;
}

/** POST /api/payments/paynow/initiate */
export async function paynowInitiateRoute(request: Request): Promise<Response> {
  if (request.method !== "POST") return json({ error: "Method not allowed", code: "method" }, 405);
  try {
    const user = await readCurrentUser(request);
    if (!user) return json({ error: "Sign in or create an account before starting checkout.", code: "unauthorized" }, 401);
    if (user.unlocked) return json({ alreadyUnlocked: true, unlocked: true, message: "Lifetime Access is already active on this account." }, 200);

    const keys = credentials();
    if (!keys) {
      return json(
        { configured: false, code: "paynow_not_configured", error: "Checkout is not switched on yet. Please contact support@cvgulfpro.com." },
        503,
      );
    }

    const settings = await readSettings();
    const amount = settings.priceUsd;
    const origin = new URL(request.url).origin;
    const reference = `CVGP-${Date.now()}-${randomBytes(3).toString("hex").toUpperCase()}`;
    const returnUrl = withReference(process.env.PAYNOW_RETURN_URL?.trim() || `${origin}/dashboard?payment=return`, reference);
    const resultUrl = process.env.PAYNOW_RESULT_URL?.trim() || `${origin}/api/payments/paynow/webhook`;

    const fields: Record<string, string> = {
      id: keys.integrationId,
      reference,
      amount,
      additionalinfo: `CV Gulf Pro Lifetime Access (${settings.priceLabel})`,
      returnurl: returnUrl,
      resulturl: resultUrl,
      authemail: user.email,
      status: "Message",
    };
    fields.hash = computePaynowHash(fields, keys.integrationKey);

    const record: PendingPayment = { reference, email: user.email, amount, currency: "USD", status: "pending", createdAt: Date.now() };
    await savePayment(record);
    await indexPayment(record);

    const endpoint = process.env.PAYNOW_INITIATE_URL?.trim() || "https://www.paynow.co.zw/interface/initiatetransaction";
    let reply: Record<string, string>;
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(fields).toString(),
        signal: AbortSignal.timeout(15_000),
      });
      reply = parsePaynowMessage(await response.text());
    } catch {
      return json({ configured: true, code: "paynow_network_error", error: "Could not reach PayNow right now. Please try again shortly." }, 502);
    }

    if (reply.status?.toLowerCase() !== "ok" || !reply.browserurl) {
      console.error("PayNow initiate refused", reply.error ?? reply.status ?? "no status");
      return json(
        { configured: true, code: "paynow_initiate_failed", error: reply.error || "Could not start PayNow checkout. Please try again or contact support@cvgulfpro.com." },
        502,
      );
    }
    if (!verifyPaynowMessage(reply, keys.integrationKey)) {
      console.error("PayNow initiate reply failed hash check", reference);
      return json({ configured: true, code: "paynow_invalid_reply", error: "PayNow's reply could not be verified. Please try again." }, 502);
    }

    record.pollUrl = reply.pollurl;
    await savePayment(record);
    return json({ configured: true, reference, amount, currency: "USD", redirectUrl: reply.browserurl });
  } catch (error) {
    return storageError(error);
  }
}

/**
 * POST /api/payments/paynow/webhook (PayNow result URL).
 * Accepts only hash-valid messages for references we created, then confirms
 * the status by polling PayNow before unlocking or revoking.
 */
export async function paynowWebhookRoute(request: Request): Promise<Response> {
  if (request.method !== "POST") return json({ error: "Method not allowed", code: "method" }, 405);
  const keys = credentials();
  if (!keys) return json({ error: "PayNow webhook is not configured.", code: "paynow_not_configured" }, 503);

  const fields = parsePaynowMessage(await request.text());
  if (!verifyPaynowMessage(fields, keys.integrationKey)) {
    return json({ error: "Invalid PayNow signature.", code: "invalid_signature" }, 403);
  }
  const reference = (fields.reference ?? "").trim();
  try {
    const record = await loadPayment(reference);
    // Unknown reference: acknowledge so PayNow stops retrying, but change nothing.
    if (!record) return json({ ok: true, reference, ignored: "unknown_reference" });

    const pollUrl = fields.pollurl || record.pollUrl;
    const confirmed = pollUrl ? await pollPaynow(pollUrl, keys.integrationKey) : null;
    if (!confirmed) {
      // Could not confirm with PayNow yet: ask PayNow to retry later.
      return json({ error: "Could not confirm the payment with PayNow yet.", code: "unconfirmed" }, 503);
    }
    const status = await applyPaynowStatus(record, confirmed);
    return json({ ok: true, reference, status });
  } catch (error) {
    return storageError(error);
  }
}

/**
 * GET /api/payments/paynow/status?ref=CVGP-...
 * Used by the return page: polls PayNow for the signed-in customer's payment.
 */
export async function paynowStatusRoute(request: Request): Promise<Response> {
  if (request.method !== "GET") return json({ error: "Method not allowed", code: "method" }, 405);
  try {
    const user = await readCurrentUser(request);
    if (!user) return json({ error: "Sign in to check your payment.", code: "unauthorized" }, 401);
    if (user.unlocked) return json({ status: "paid", unlocked: true });
    const reference = new URL(request.url).searchParams.get("ref")?.trim() ?? "";
    const record = await loadPayment(reference);
    if (!record || record.email !== user.email) return json({ status: "unknown", unlocked: false });
    const keys = credentials();
    if (record.status === "pending" && record.pollUrl && keys) {
      const confirmed = await pollPaynow(record.pollUrl, keys.integrationKey);
      if (confirmed) await applyPaynowStatus(record, confirmed);
    }
    return json({ status: record.status, unlocked: record.status === "paid" });
  } catch (error) {
    return storageError(error);
  }
}
