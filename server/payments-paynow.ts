import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { markAccountUnlockedByEmail, readCurrentUser } from "./auth.js";
import { json } from "./http.js";
import { platformStatus } from "./status.js";

export type PendingPayment = {
  reference: string;
  email: string;
  amount: string;
  currency: "AED";
  status: "pending" | "paid" | "failed";
  createdAt: number;
  paidAt?: number;
};

const pendingPayments = new Map<string, PendingPayment>();

async function redisCommand(command: (string | number)[]) {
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

async function savePayment(record: PendingPayment) {
  pendingPayments.set(record.reference, record);
  if (platformStatus().storageConfigured) {
    await redisCommand(["SET", `cvgulf:paynow:${record.reference}`, JSON.stringify(record), "EX", 60 * 60 * 24 * 30]);
  }
}

async function loadPayment(reference: string): Promise<PendingPayment | null> {
  const local = pendingPayments.get(reference);
  if (local) return local;
  if (platformStatus().storageConfigured) {
    const raw = await redisCommand(["GET", `cvgulf:paynow:${reference}`]);
    if (typeof raw === "string" && raw) {
      try {
        return JSON.parse(raw) as PendingPayment;
      } catch {
        return null;
      }
    }
  }
  return null;
}

/** Standard PayNow SHA-512 hash over ordered field values + integration key. */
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

/**
 * POST /api/payments/paynow/initiate
 * Validates signed-in user, reads PAYNOW_INTEGRATION_ID & PAYNOW_INTEGRATION_KEY from env,
 * returns 503 if PayNow is not yet configured, or initiates a live 49 AED PayNow checkout session.
 */
export async function paynowInitiateRoute(request: Request): Promise<Response> {
  if (request.method !== "POST") return json({ error: "Method not allowed", code: "method" }, 405);

  const user = await readCurrentUser(request);
  if (!user) {
    return json({ error: "Sign in or create an account before starting checkout.", code: "unauthorized" }, 401);
  }
  if (user.unlocked) {
    return json({ alreadyUnlocked: true, unlocked: true, message: "Lifetime Access is already active on this account." }, 200);
  }

  const integrationId = process.env.PAYNOW_INTEGRATION_ID?.trim();
  const integrationKey = process.env.PAYNOW_INTEGRATION_KEY?.trim();
  if (!integrationId || !integrationKey) {
    return json(
      {
        configured: false,
        code: "paynow_not_configured",
        error: "PayNow 49 AED checkout is ready for activation. Payment gateway credentials have not been configured on the server yet.",
      },
      503,
    );
  }

  const origin = new URL(request.url).origin;
  const returnUrl = process.env.PAYNOW_RETURN_URL?.trim() || `${origin}/dashboard?payment=return`;
  const resultUrl = process.env.PAYNOW_RESULT_URL?.trim() || `${origin}/api/payments/paynow/webhook`;
  const reference = `CVGP-${Date.now()}-${randomBytes(3).toString("hex").toUpperCase()}`;

  const fields: Record<string, string> = {
    id: integrationId,
    reference,
    amount: "49.00",
    additionalinfo: "CV Gulf Pro - 49 AED Once-Off Lifetime Access",
    returnurl: returnUrl,
    resulturl: resultUrl,
    authemail: user.email,
    status: "Message",
  };
  fields.hash = computePaynowHash(fields, integrationKey);

  await savePayment({
    reference,
    email: user.email,
    amount: "49.00",
    currency: "AED",
    status: "pending",
    createdAt: Date.now(),
  });

  const endpoint = process.env.PAYNOW_INITIATE_URL?.trim() || "https://www.paynow.co.zw/interface/initiatetransaction";
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(fields).toString(),
      signal: AbortSignal.timeout(15_000),
    });
    const text = await response.text();
    const parsed = Object.fromEntries(new URLSearchParams(text).entries());
    if (parsed.status?.toLowerCase() !== "ok" || !parsed.browserurl) {
      return json(
        {
          configured: true,
          code: "paynow_initiate_failed",
          error: parsed.error || "Could not start PayNow checkout. Please try again or contact support@cvgulfpro.com.",
        },
        502,
      );
    }
    return json({
      configured: true,
      reference,
      amount: "49.00",
      currency: "AED",
      redirectUrl: parsed.browserurl,
      pollUrl: parsed.pollurl || null,
    });
  } catch {
    return json(
      {
        configured: true,
        code: "paynow_network_error",
        error: "Could not reach PayNow right now. Please try again shortly.",
      },
      502,
    );
  }
}

/**
 * POST /api/payments/paynow/webhook
 * Verifies PayNow SHA-512 hash (or optional HMAC webhook secret) and marks the user's account unlocked=true
 * ONLY when status is Paid.
 */
export async function paynowWebhookRoute(request: Request): Promise<Response> {
  if (request.method !== "POST") return json({ error: "Method not allowed", code: "method" }, 405);

  const integrationKey = process.env.PAYNOW_INTEGRATION_KEY?.trim();
  const webhookSecret = process.env.PAYNOW_WEBHOOK_SECRET?.trim();
  if (!integrationKey && !webhookSecret) {
    return json({ error: "PayNow webhook is not configured.", code: "paynow_not_configured" }, 503);
  }

  const rawText = await request.text();
  const contentType = request.headers.get("content-type") ?? "";
  let fields: Record<string, string> = {};
  if (contentType.includes("application/json")) {
    try {
      const obj = JSON.parse(rawText) as Record<string, unknown>;
      for (const [k, v] of Object.entries(obj)) fields[k] = String(v ?? "");
    } catch {
      return json({ error: "Invalid JSON payload.", code: "invalid" }, 400);
    }
  } else {
    fields = Object.fromEntries(new URLSearchParams(rawText).entries());
  }

  // Verify signature: either PayNow SHA-512 hash field or x-paynow-signature HMAC-SHA256
  let verified = false;
  if (integrationKey && fields.hash) {
    const expected = computePaynowHash(fields, integrationKey);
    verified = safeEqual(fields.hash, expected);
  }
  const hmacHeader = request.headers.get("x-paynow-signature")?.trim();
  if (!verified && webhookSecret && hmacHeader) {
    const expectedHmac = createHmac("sha256", webhookSecret).update(rawText).digest("hex");
    verified = safeEqual(hmacHeader, expectedHmac);
  }
  if (!verified) {
    return json({ error: "Invalid PayNow signature.", code: "invalid_signature" }, 403);
  }

  const reference = (fields.reference ?? "").trim();
  const status = (fields.status ?? "").trim().toLowerCase();
  if (!reference) return json({ error: "Missing payment reference.", code: "invalid" }, 400);

  const record = await loadPayment(reference);
  const email = (record?.email || fields.authemail || fields.email || "").trim().toLowerCase();

  if (status === "paid" || status === "awaiting delivery" || status === "delivered") {
    if (record) {
      record.status = "paid";
      record.paidAt = Date.now();
      await savePayment(record);
    }
    if (email) {
      await markAccountUnlockedByEmail(email, reference);
    }
    return json({ ok: true, reference, unlocked: Boolean(email) });
  }

  if (record && (status === "cancelled" || status === "failed" || status === "disputed")) {
    record.status = "failed";
    await savePayment(record);
  }
  return json({ ok: true, reference, status, unlocked: false });
}
