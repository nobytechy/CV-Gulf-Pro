import { z } from "zod";
import { CvContentSchema, type CvContent } from "./builder-model.js";

export const LanguageSchema = z.enum(["en", "ar"]);
const line = z.string().trim().min(1).max(3000);

export const DraftInput = z.object({
  role: line.max(160),
  sector: z.string().max(120).default(""),
  years: z.string().max(40).default(""),
  seniority: z.string().max(80).default(""),
  notes: z.string().max(8000).default(""),
  language: LanguageSchema.default("en"),
});
export const DraftResult = z.object({
  headline: line.max(180),
  summary: line.max(2000),
  skills: z.array(line).min(3).max(24),
  bullets: z.array(line).min(3).max(8),
});

export const SummaryInput = z.object({
  summary: line.max(8000),
  mode: z.enum(["concise", "impact", "senior", "ats"]),
  role: z.string().max(160).default(""),
  language: LanguageSchema,
});
export const SummaryResult = z.object({ summary: line.max(2000) });

export const BulletsInput = z.object({
  title: line.max(200),
  company: z.string().max(200).default(""),
  bullets: z.string().max(8000).default(""),
  language: LanguageSchema,
});
export const BulletsResult = z.object({ bullets: z.array(line).min(2).max(8) });

export const SkillsInput = z.object({
  role: line.max(200),
  sector: z.string().max(120).default(""),
  summary: z.string().max(8000).default(""),
  existing: z.string().max(4000).default(""),
  language: LanguageSchema,
});
export const SkillsResult = z
  .object({
    hard: z.array(line).max(12),
    soft: z.array(line).max(8),
    extras: z.array(line).max(8),
  })
  .refine((value) => value.hard.length + value.soft.length + value.extras.length > 0);

export const TranslationInput = z
  .object({
    content: CvContentSchema,
    source: LanguageSchema,
    target: LanguageSchema,
    digits: z.enum(["western", "indic"]).default("western"),
  })
  .refine((value) => value.source !== value.target, "Choose a different target language");

export const InsightsInput = z.object({
  sector: line.max(120),
  role: line.max(160),
  language: LanguageSchema.default("en"),
});
export const InsightsResult = z.object({
  inDemandSkills: z.array(line).min(3).max(10),
  salaryGuidance: line.max(700),
  recruiterExpectations: z.array(line).min(2).max(6),
  hiringTrends: z.array(line).min(2).max(6),
});

export const AtsInput = z.object({
  content: CvContentSchema,
  jobDescription: line.max(12000),
  role: z.string().max(160).default(""),
  sector: z.string().max(120).default(""),
  language: LanguageSchema,
});
export const AtsResult = z.object({
  score: z.number().min(0).max(100),
  overview: line.max(900),
  matchedKeywords: z.array(z.string().trim().min(1).max(80)).max(24),
  missingKeywords: z.array(z.string().trim().min(1).max(80)).max(24),
  recruiterNotes: z.array(line).min(1).max(6),
  summary: line.max(2000),
  skills: z.array(line).min(3).max(24),
  experience: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        bullets: z.array(line).min(1).max(8),
      }),
    )
    .max(50),
});

export const ParseInput = z
  .object({
    language: LanguageSchema.default("en"),
    text: z.string().max(50000).optional(),
    mimeType: z
      .enum([
        "text/plain",
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ])
      .optional(),
    dataBase64: z.string().max(4_500_000).optional(),
  })
  .refine((value) => Boolean(value.text?.trim() || value.dataBase64), "Provide CV text or a file");

export const ParsedCvSchema = z.object({
  fullName: z.string().default(""),
  headline: z.string().default(""),
  email: z.string().default(""),
  phone: z.string().default(""),
  linkedin: z.string().default(""),
  portfolio: z.string().default(""),
  location: z.string().default(""),
  nationality: z.string().default(""),
  visaStatus: z.string().default(""),
  drivingLicense: z.string().default(""),
  noticePeriod: z.string().default(""),
  availability: z.string().default(""),
  dateOfBirth: z.string().default(""),
  emiratesId: z.string().default(""),
  summary: z.string().default(""),
  skills: z.array(z.string()).default([]),
  experience: z
    .array(
      z.object({
        title: z.string().default(""),
        company: z.string().default(""),
        period: z.string().default(""),
        bullets: z.array(z.string()).default([]),
      }),
    )
    .default([]),
  education: z
    .array(
      z.object({
        degree: z.string().default(""),
        school: z.string().default(""),
        year: z.string().default(""),
      }),
    )
    .default([]),
  languages: z
    .array(
      z.object({
        name: z.string().default(""),
        level: z.string().default(""),
      }),
    )
    .default([]),
});

export class AiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "AiError";
  }
}

export function parseAiJson<S extends z.ZodTypeAny>(text: string, schema: S): z.output<S> {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return schema.parse(JSON.parse(cleaned));
  } catch {
    throw new AiError(
      502,
      "unreadable",
      "The assistant returned an unreadable result. Your CV has not changed; please try again.",
    );
  }
}

export function validateTranslation(
  source: CvContent,
  output: unknown,
  digits: "western" | "indic",
  target: "en" | "ar",
): CvContent {
  const unwrapped =
    output &&
    typeof output === "object" &&
    "content" in output &&
    Object.keys(output).length <= 2
      ? (output as { content: unknown }).content
      : output;
  let translated: CvContent;
  try {
    translated = CvContentSchema.strict().parse(unwrapped);
  } catch {
    throw new AiError(
      502,
      "structure",
      "Translation changed the CV structure. Your original CV has been kept.",
    );
  }
  for (const key of ["experience", "education", "languages"] as const) {
    if (
      translated[key].length !== source[key].length ||
      translated[key].some((row, index) => row.id !== source[key][index]?.id)
    ) {
      throw new AiError(
        502,
        "structure",
        "Translation changed the CV structure. Your original CV has been kept.",
      );
    }
  }
  const convert = (value: string) =>
    value.replace(/[٠-٩0-9]/g, (digit) => {
      const index = "٠١٢٣٤٥٦٧٨٩".indexOf(digit);
      const western = index < 0 ? digit : String(index);
      return target === "ar" && digits === "indic" ? ("٠١٢٣٤٥٦٧٨٩"[Number(western)] ?? western) : western;
    });
  const visit = (value: unknown, key = ""): unknown => {
    if (typeof value === "string") {
      if (key === "id") return value;
      return value
        .split(/((?:https?:\/\/|www\.)\S+|\S+@\S+\.[^\s]+|[A-Za-z][A-Za-z0-9]*)/g)
        .map((part, index) => (index % 2 ? part : convert(part)))
        .join("");
    }
    if (Array.isArray(value)) return value.map((item) => visit(item));
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([entryKey, entry]) => [entryKey, visit(entry, entryKey)]));
    }
    return value;
  };
  return CvContentSchema.parse(visit(translated));
}

export const INSIGHT_DISCLAIMER = {
  en: "AI-generated guidance. This is not a verified salary survey, official statistic, or hiring guarantee.",
  ar: "إرشاد مُولَّد بالذكاء الاصطناعي. ليس مسحًا معتمدًا للرواتب ولا إحصائية رسمية ولا ضمانًا للتوظيف.",
} as const;
