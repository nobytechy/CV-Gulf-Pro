import { randomBytes } from "node:crypto";
import { z } from "zod";
import { post } from "./http.js";
import { platformStatus } from "./status.js";

const topics = ["payments", "downloads", "account", "whatsapp", "general"] as const;

const SupportInput = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  topic: z.enum(topics),
  message: z.string().trim().min(10).max(4000),
});

export type SupportTicket = z.infer<typeof SupportInput> & { reference: string; createdAt: number };

const inbox: SupportTicket[] = [];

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
    return response.json();
  } catch {
    return null;
  }
}

async function sendSupportEmail(ticket: SupportTicket): Promise<boolean> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const toEmail = process.env.SUPPORT_EMAIL?.trim() || "support@cvgulfpro.com";
  const fromEmail = process.env.SUPPORT_FROM_EMAIL?.trim() || "CV Gulf Pro Support <support@cvgulfpro.com>";
  if (resendKey) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          reply_to: ticket.email,
          subject: `[CV Gulf Pro Support ${ticket.reference}] ${ticket.topic} — ${ticket.name}`,
          text: [
            `Reference: ${ticket.reference}`,
            `From: ${ticket.name} <${ticket.email}>`,
            `Topic: ${ticket.topic}`,
            "",
            ticket.message,
          ].join("\n"),
        }),
        signal: AbortSignal.timeout(8000),
      });
      return response.ok;
    } catch {
      return false;
    }
  }
  return false;
}

export const supportRoute = post(SupportInput, async (data) => {
  const ticket: SupportTicket = {
    ...data,
    email: data.email.toLowerCase(),
    reference: `CG-${randomBytes(4).toString("hex").toUpperCase()}`,
    createdAt: Date.now(),
  };
  inbox.push(ticket);
  let stored = false;
  if (platformStatus().storageConfigured) {
    const res = await redis(["LPUSH", "cvgulf:support", JSON.stringify(ticket)]);
    stored = res !== null;
  }
  const emailed = await sendSupportEmail(ticket);
  return {
    received: true,
    reference: ticket.reference,
    stored,
    emailed,
    message: emailed
      ? "We received your request and forwarded it to support@cvgulfpro.com. We reply Sunday to Thursday, 9:00–18:00 Gulf Standard Time, usually within one business day."
      : "Your request has been logged with reference " +
        ticket.reference +
        ". For urgent matters you can also email support@cvgulfpro.com directly (Sunday to Thursday, 9:00–18:00 GST).",
  };
});

export function supportInbox() {
  return inbox;
}
