import { z } from "zod";
import { grokStructuredJson } from "./grok.js";
import { post } from "./http.js";

const Input = z.object({
  language: z.enum(["en", "ar"]).default("en"),
  tone: z.string().max(80).default("Standard Professional"),
  fullName: z.string().max(160).default(""),
  jobTitle: z.string().max(160).default(""),
  company: z.string().max(160).default(""),
  manager: z.string().max(160).default(""),
  emirate: z.string().max(80).default("Dubai"),
  notice: z.string().max(80).default("30 days"),
  resignationDate: z.string().max(40).default(""),
  lastDay: z.string().max(40).default(""),
  requestCertificate: z.boolean().default(false),
  requestSettlement: z.boolean().default(false),
  requestVisa: z.boolean().default(false),
  draft: z.string().trim().min(40).max(8000),
});

const Output = z.object({ letter: z.string().trim().min(40).max(8000) });

export const resignationRoute = post(Input, async (data) => {
  return grokStructuredJson(
    `You polish a UAE resignation letter. Return ONLY JSON {"letter": string}. Tone: ${data.tone}. Language: ${data.language === "ar" ? "Arabic" : "English"}. Keep every name, date, company, and request that is already in the draft. Do not invent salary figures, grievances, or a new employer. No markdown.`,
    JSON.stringify(data),
    Output,
    1400,
    0.3,
    (raw) => {
      if (!raw || typeof raw !== "object") return raw;
      const obj = raw as Record<string, unknown>;
      return { letter: typeof obj.letter === "string" ? obj.letter.trim().slice(0, 8000) : "" };
    },
  );
});
