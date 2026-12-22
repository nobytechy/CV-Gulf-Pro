import { z } from "zod";
import { json } from "./http.js";
import { searchLiveJobs } from "./jobs.js";
import { platformStatus } from "./status.js";

const AlertInput = z.object({
  phone: z.string().trim().min(8).max(20),
  roles: z.string().trim().min(2).max(300),
  emirate: z.string().max(80).default("Dubai"),
  frequency: z.enum(["daily", "weekly"]).default("weekly"),
  active: z.boolean().default(true),
});

export type AlertRecord = z.infer<typeof AlertInput> & { phoneKey: string; updatedAt: number };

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
  const record: AlertRecord = { ...parsed.data, phone: `+${phoneKey}`, phoneKey, updatedAt: Date.now() };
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
  await redis(["SET", `cvgulf:alert:${phoneKey}`, JSON.stringify(record)]);
  const index = await readIndex();
  if (!index.includes(phoneKey)) index.push(phoneKey);
  await redis(["SET", "cvgulf:alert-index", JSON.stringify(index)]);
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
  await redis(["DEL", `cvgulf:alert:${phoneKey}`]);
  const index = (await readIndex()).filter((item) => item !== phoneKey);
  await redis(["SET", "cvgulf:alert-index", JSON.stringify(index)]);
  return json({ ...status, removed: true, mode: "live" as const });
}

export async function jobAlertsCronRoute(request: Request) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return json({ error: "Method not allowed", code: "method" }, 405);
  }
  const secret = process.env.CRON_SECRET?.trim();
  if (secret) {
    const header = request.headers.get("authorization") ?? "";
    if (header !== `Bearer ${secret}`) return json({ error: "Unauthorized", code: "unauthorized" }, 401);
  }
  const status = platformStatus();
  if (!status.storageConfigured || !status.firecrawlConfigured || !status.whatsappConfigured) {
    return json({ ...status, sent: 0, checked: 0, mode: "demo" as const });
  }
  const index = await readIndex();
  let sent = 0;
  const weekday = new Date().getUTCDay();
  for (const phoneKey of index) {
    const raw = await redis(["GET", `cvgulf:alert:${phoneKey}`]);
    if (typeof raw !== "string") continue;
    const alert = JSON.parse(raw) as AlertRecord;
    if (!alert.active) continue;
    if (alert.frequency === "weekly" && weekday !== 1) continue;
    const found = await searchLiveJobs(alert.roles.split(",")[0]?.trim() || alert.roles, alert.emirate, 3);
    if (found.mode !== "live" || found.jobs.length === 0) continue;
    const lines = found.jobs.map((job) => `${job.title} — ${job.url}`).join("\n");
    const ok = await sendTemplate(alert.phone, lines);
    if (ok) sent += 1;
  }
  return json({ ...status, sent, checked: index.length, mode: "live" as const });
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
        language: { code: "en" },
        components: [
          {
            type: "body",
            parameters: [{ type: "text", text: bodyText.slice(0, 900) }],
          },
        ],
      },
    }),
  });
  return response.ok;
}

async function readIndex() {
  const raw = await redis(["GET", "cvgulf:alert-index"]);
  if (typeof raw !== "string" || !raw) return [] as string[];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

async function redis(command: string[]) {
  const url = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as { result?: unknown };
  return payload.result ?? null;
}

function normalisePhone(value: string) {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = `971${digits.slice(1)}`;
  if (digits.length === 9) digits = `971${digits}`;
  return digits;
}
