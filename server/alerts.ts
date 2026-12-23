import { z } from "zod";
import { json } from "./http.js";
import { searchLiveJobs } from "./jobs.js";
import { readCurrentUser } from "./auth.js";
import { platformStatus } from "./status.js";
import { redis as sharedRedis } from "./store.js";

const AlertInput = z.object({
  phone: z.string().trim().min(8).max(20),
  roles: z.string().trim().min(2).max(300),
  emirate: z.string().max(80).default("Dubai"),
  frequency: z.enum(["daily", "weekly"]).default("weekly"),
  active: z.boolean().default(true),
});

export type AlertRecord = z.infer<typeof AlertInput> & { phoneKey: string; updatedAt: number; ownerEmail?: string };

const PHONES = "cvgulf:alert-phones";

/**
 * WhatsApp Business Cloud API (Meta) adapter.
 *
 * TODO(developer):
 * 1. In Meta Business Manager, add a WhatsApp product and a phone number.
 * 2. Create a message template and set WHATSAPP_TEMPLATE_NAME to its approved name.
 * 3. Put the permanent token in WHATSAPP_ACCESS_TOKEN and the sender id in
 *    WHATSAPP_PHONE_NUMBER_ID. Never expose them to the browser.
 * 4. Optional: UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN store alerts.
 *    Without Redis the API accepts the form in demo mode and does not send.
 * 5. The cron calls this sender only when whatsappConfigured and storageConfigured
 *    are both true, and only with jobs Firecrawl actually returned.
 */
export async function whatsAppAlertRoute(request: Request) {
  if (request.method === "DELETE") return removeAlert(request);
  if (request.method !== "POST") return json({ error: "Method not allowed", code: "method" }, 405);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Request body must be JSON.", code: "invalid" }, 400);
  }
  const parsed = AlertInput.safeParse(body);
  if (!parsed.success) return json({ error: "Check the WhatsApp number and target roles.", code: "invalid" }, 400);
  const phoneKey = normalisePhone(parsed.data.phone);
  if (!phoneKey.startsWith("971")) {
    return json({ error: "Use a UAE mobile number, starting with +971.", code: "invalid" }, 400);
  }
  // Alerts are always tied to a signed-in account, so nobody can subscribe a stranger's number.
  const user = await readCurrentUser(request);
  if (!user) return json({ error: "Please sign in to set up WhatsApp alerts.", code: "login_required" }, 401);
  const record: AlertRecord = { ...parsed.data, phone: `+${phoneKey}`, phoneKey, updatedAt: Date.now(), ownerEmail: user.email };
  const status = platformStatus();
  if (!status.storageConfigured || !status.whatsappConfigured) {
    return json({
      ...status,
      saved: false,
      mode: "demo" as const,
      record,
      notice: "Demo mode. The alert was not stored and no WhatsApp message was sent.",
    });
  }
  const existing = await readAlert(phoneKey);
  if (existing?.ownerEmail && existing.ownerEmail !== user.email) {
    return json({ error: "That WhatsApp number is already linked to another account.", code: "invalid" }, 409);
  }
  await redis(["SET", `cvgulf:alert:${phoneKey}`, JSON.stringify(record)]);
  await redis(["SADD", PHONES, phoneKey]);
  return json({ ...status, saved: true, mode: "live" as const, record, notice: "Alert saved. Messages send only after the template is approved." });
}

async function removeAlert(request: Request) {
  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const phone = z.object({ phone: z.string().min(8).max(20) }).safeParse(body);
  if (!phone.success) return json({ error: "Provide the WhatsApp number to remove.", code: "invalid" }, 400);
  const phoneKey = normalisePhone(phone.data.phone);
  const status = platformStatus();
  if (!status.storageConfigured) return json({ ...status, removed: false, mode: "demo" as const });
  const user = await readCurrentUser(request);
  if (!user) return json({ error: "Please sign in to manage WhatsApp alerts.", code: "login_required" }, 401);
  const existing = await readAlert(phoneKey);
  if (existing?.ownerEmail && existing.ownerEmail !== user.email) {
    return json({ error: "That WhatsApp number belongs to another account.", code: "forbidden" }, 403);
  }
  await redis(["DEL", `cvgulf:alert:${phoneKey}`]);
  await redis(["SREM", PHONES, phoneKey]);
  return json({ ...status, removed: true, mode: "live" as const });
}

export async function jobAlertsCronRoute(request: Request) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return json({ error: "Method not allowed", code: "method" }, 405);
  }
  // Always require the secret: an open cron endpoint would let anyone trigger mass WhatsApp sends.
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return json({ error: "CRON_SECRET is not set on the server.", code: "not_configured" }, 503);
  const header = request.headers.get("authorization") ?? "";
  if (header !== `Bearer ${secret}`) return json({ error: "Unauthorized", code: "unauthorized" }, 401);
  const status = platformStatus();
  if (!status.storageConfigured || !status.firecrawlConfigured || !status.whatsappConfigured) {
    return json({ ...status, sent: 0, checked: 0, mode: "demo" as const });
  }
  const index = await readIndex();
  let sent = 0;
  let checked = 0;
  const weekday = new Date().getUTCDay();
  const startedAt = Date.now();
  // Vercel allows 60 s; the Netlify scheduler sends a smaller budget (30 s limit).
  const budgetMs = Math.min(Number(request.headers.get("x-cron-budget-ms")) || 50_000, 50_000);
  const queue = [...index];
  // Five at a time, and stop before the 60-second function limit; the rest go next run.
  async function worker() {
    while (queue.length > 0 && Date.now() - startedAt < budgetMs) {
      const phoneKey = queue.shift()!;
      const alert = await readAlert(phoneKey);
      if (!alert?.active) continue;
      if (alert.frequency === "weekly" && weekday !== 1) continue;
      checked += 1;
      try {
        const found = await searchLiveJobs(alert.roles.split(",")[0]?.trim() || alert.roles, alert.emirate, 3);
        if (found.mode !== "live" || found.jobs.length === 0) continue;
        if (await sendTemplate(alert.phone, templateText(found.jobs))) sent += 1;
      } catch {
        // one failed number must not stop the others
      }
    }
  }
  await Promise.all(Array.from({ length: 5 }, worker));
  return json({ ...status, sent, checked, remaining: queue.length, mode: "live" as const });
}

async function sendTemplate(to: string, bodyText: string) {
  const access = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const template = process.env.WHATSAPP_TEMPLATE_NAME?.trim();
  if (!access || !phoneId || !template) return false;
  // TODO(developer): map bodyText into the approved template's variables.
  // A session text message is rejected outside the 24-hour window, so the
  // template name must already be approved in WhatsApp Manager.
  const response = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${access}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: to.replace(/\D/g, ""),
      type: "template",
      template: {
        name: template,
        language: { code: process.env.WHATSAPP_TEMPLATE_LANG?.trim() || "en" },
        components: [
          {
            type: "body",
            parameters: [{ type: "text", text: bodyText }],
          },
        ],
      },
    }),
  });
  return response.ok;
}

/** WhatsApp rejects template parameters containing new lines, tabs or 4+ spaces. */
export function templateText(jobs: { title: string; url: string }[]) {
  return jobs
    .map((job) => `${job.title} - ${job.url}`)
    .join(" | ")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/ {2,}/g, " ")
    .trim()
    .slice(0, 900);
}

async function readAlert(phoneKey: string): Promise<AlertRecord | null> {
  const raw = await redis(["GET", `cvgulf:alert:${phoneKey}`]);
  if (typeof raw !== "string") return null;
  try {
    return JSON.parse(raw) as AlertRecord;
  } catch {
    return null;
  }
}

/** Subscriber phones as a Redis set (safe under simultaneous sign-ups); migrates the old JSON list once. */
async function readIndex() {
  const legacy = await redis(["GET", "cvgulf:alert-index"]);
  if (typeof legacy === "string" && legacy) {
    try {
      const parsed = JSON.parse(legacy) as unknown;
      const phones = Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
      if (phones.length) await redis(["SADD", PHONES, ...phones]);
      await redis(["DEL", "cvgulf:alert-index"]);
    } catch {
      // ignore a corrupt legacy list
    }
  }
  const members = await redis(["SMEMBERS", PHONES]);
  return Array.isArray(members) ? members.filter((item): item is string => typeof item === "string") : [];
}

function redis(command: string[]) {
  return sharedRedis(command);
}

function normalisePhone(value: string) {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = `971${digits.slice(1)}`;
  if (digits.length === 9) digits = `971${digits}`;
  return digits;
}
