import { z } from "zod";
import { AiError } from "../src/lib/ai-schemas.js";
import { extractUpload } from "./extract.js";
import { grokStructuredJson } from "./grok.js";
import { post } from "./http.js";
import { editorSystem } from "./prompts.js";

const Input = z
  .object({
    language: z.enum(["en", "ar"]).default("en"),
    tone: z.enum(["formal", "confident", "warm", "concise"]).default("formal"),
    emirate: z.string().max(80).default("Dubai"),
    jobTitle: z.string().trim().min(1).max(160),
    company: z.string().trim().min(1).max(160),
    hiringManager: z.string().max(120).default(""),
    jobDescription: z.string().max(12000).optional(),
    mimeType: z
      .enum([
        "text/plain",
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ])
      .optional(),
    dataBase64: z.string().max(4_500_000).optional(),
    candidate: z.object({
      fullName: z.string().max(200).default(""),
      headline: z.string().max(200).default(""),
      summary: z.string().max(4000).default(""),
      skills: z.string().max(2000).default(""),
      email: z.string().max(200).default(""),
      phone: z.string().max(80).default(""),
    }),
  })
  .refine((value) => Boolean(value.jobDescription?.trim() || value.dataBase64), "Provide a job description or a file");

const Output = z.object({ letter: z.string().trim().min(80).max(6000) });

export const coverLetterRoute = post(Input, async (data) => {
  const fromFile = data.dataBase64 ? await extractUpload(data.mimeType, data.dataBase64) : "";
  const description = `${data.jobDescription?.trim() ?? ""}\n${fromFile}`.trim().slice(0, 12_000);
  if (description.length < 20) {
    throw new AiError(422, "no_cv_text", "The job description was too short to tailor a letter.");
  }
  return grokStructuredJson(
    editorSystem(
      data.language,
      `Write one cover letter as JSON {"letter": string}. Tone: ${data.tone}. Emirate context: ${data.emirate}. Address ${data.hiringManager || "the hiring team"}. Use only facts from the candidate. Do not invent employers, metrics, or visas. 3 to 5 short paragraphs. No markdown.`,
    ),
    JSON.stringify({
      jobTitle: data.jobTitle,
      company: data.company,
      hiringManager: data.hiringManager,
      jobDescription: description,
      candidate: data.candidate,
    }),
    Output,
    1600,
    0.4,
    (raw) => {
      if (!raw || typeof raw !== "object") return raw;
      const obj = raw as Record<string, unknown>;
      return { letter: typeof obj.letter === "string" ? obj.letter.trim().slice(0, 6000) : "" };
    },
  );
});
