import { z } from "zod";

const text = z.string().max(30000).default("");

export const ExperienceSchema = z.object({
  id: z.string().min(1).max(80),
  title: text,
  company: text,
  period: text,
  bullets: text,
});
export const EducationSchema = z.object({
  id: z.string().min(1).max(80),
  degree: text,
  school: text,
  year: text,
});
export const LanguageRowSchema = z.object({
  id: z.string().min(1).max(80),
  name: text,
  level: text,
});

export const CvContentSchema = z.object({
  fullName: text,
  headline: text,
  location: text,
  nationality: text,
  visaStatus: text,
  drivingLicense: text,
  noticePeriod: text,
  availability: text,
  summary: text,
  skills: text,
  experience: z.array(ExperienceSchema).max(50).default([]),
  education: z.array(EducationSchema).max(50).default([]),
  languages: z.array(LanguageRowSchema).max(50).default([]),
});

export type CvContent = z.infer<typeof CvContentSchema>;
export type ExperienceItem = z.infer<typeof ExperienceSchema>;
export type EducationItem = z.infer<typeof EducationSchema>;
export type LanguageItem = z.infer<typeof LanguageRowSchema>;

export const contentKeys = [
  "fullName",
  "headline",
  "location",
  "nationality",
  "visaStatus",
  "drivingLicense",
  "noticePeriod",
  "availability",
  "summary",
  "skills",
  "experience",
  "education",
  "languages",
] as const satisfies readonly (keyof CvContent)[];

const legacyTemplates: Record<string, "classic" | "modern" | "creative"> = {
  corporate: "classic",
  public: "classic",
  classic: "classic",
  ats: "classic",
  modern: "modern",
  dubai: "modern",
  creative: "creative",
  difc: "creative",
};

const TemplateSchema = z
  .string()
  .optional()
  .transform((value, ctx) => {
    if (!value) return "classic" as const;
    const mapped = legacyTemplates[value];
    if (!mapped) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Unknown template" });
      return z.NEVER;
    }
    return mapped;
  });

export const templateIds = ["classic", "modern", "creative"] as const;
export type TemplateId = (typeof templateIds)[number];

const IdentitySchema = z.object({
  email: text,
  phone: text,
  linkedin: text,
  portfolio: text,
  photoUrl: z.string().max(2_100_000).default(""),
  showPhoto: z.boolean().default(true),
  dateOfBirth: text,
  emiratesId: text,
  showDateOfBirth: z.boolean().default(false),
  showEmiratesId: z.boolean().default(false),
  cvLanguage: z.enum(["en", "ar"]).default("en"),
  template: TemplateSchema,
  targetRole: text,
  sector: text,
});

export type Identity = z.infer<typeof IdentitySchema>;

export const BuilderCvSchema = IdentitySchema.extend(CvContentSchema.shape)
  .extend({
    content: z.object({ en: CvContentSchema, ar: CvContentSchema }).optional(),
  })
  .transform((data) => {
    const flat = CvContentSchema.parse(data);
    let content = data.content;
    if (!content) {
      const empty = CvContentSchema.parse({});
      content = {
        en: data.cvLanguage === "en" ? flat : empty,
        ar: data.cvLanguage === "ar" ? flat : empty,
      };
    } else if (!hasContent(content[data.cvLanguage]) && hasContent(flat)) {
      content = { ...content, [data.cvLanguage]: flat };
    }
    const identity = IdentitySchema.parse(data);
    return { ...identity, content, ...content[identity.cvLanguage] };
  });

export type CV = z.infer<typeof BuilderCvSchema>;

export function hasContent(content: CvContent) {
  return Object.values(content).some((value) =>
    typeof value === "string" ? Boolean(value.trim()) : value.length > 0,
  );
}

export function blankCv(patch: Partial<CV> = {}): CV {
  return BuilderCvSchema.parse(patch);
}

function pick<T extends object, K extends keyof T>(source: T, keys: readonly K[]): Pick<T, K> {
  const result = {} as Pick<T, K>;
  for (const key of keys) result[key] = source[key];
  return result;
}

const identityKeys = [
  "email",
  "phone",
  "linkedin",
  "portfolio",
  "photoUrl",
  "showPhoto",
  "dateOfBirth",
  "emiratesId",
  "showDateOfBirth",
  "showEmiratesId",
  "cvLanguage",
  "template",
  "targetRole",
  "sector",
] as const satisfies readonly (keyof Identity)[];

export function patchCv(cv: CV, patch: Partial<CV>): CV {
  const language = patch.cvLanguage ?? cv.cvLanguage;
  const contentPatch = pick(patch as CvContent, contentKeys.filter((key) => key in patch));
  const current = CvContentSchema.parse({ ...cv.content[cv.cvLanguage], ...contentPatch });
  const content = patch.content ?? { ...cv.content, [cv.cvLanguage]: current };
  const identity = {
    ...pick(cv, identityKeys),
    ...pick(patch as Identity, identityKeys.filter((key) => key in patch)),
    cvLanguage: language,
  };
  return { ...identity, content, ...content[language] };
}

export function setContent(cv: CV, language: "en" | "ar", next: CvContent, switchLanguage = true): CV {
  const content = { ...cv.content, [language]: CvContentSchema.parse(next) };
  const active = switchLanguage ? language : cv.cvLanguage;
  return { ...cv, content, cvLanguage: active, ...content[active] };
}

export function readStoredCv(raw: string | null): CV | null {
  if (!raw) return null;
  try {
    const result = BuilderCvSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function uid(): string {
  return crypto.randomUUID();
}
