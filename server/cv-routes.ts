import {
  AtsInput,
  AtsResult,
  BulletsInput,
  BulletsResult,
  DraftInput,
  DraftResult,
  InsightsInput,
  InsightsResult,
  SkillsInput,
  SkillsResult,
  SummaryInput,
  SummaryResult,
  AiError,
  TranslationInput,
  validateTranslation,
} from "../src/lib/ai-schemas.js";
import { extractJsonText, grokJson, grokStructuredJson } from "./grok.js";
import { post } from "./http.js";
import { editorSystem, guidanceSystem } from "./prompts.js";

const user = (value: unknown) => JSON.stringify(value);

function cleanStringArray(value: unknown, max: number, itemMax = 400): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === "string" ? item.trim().slice(0, itemMax) : ""))
    .filter(Boolean)
    .slice(0, max);
}

export const draftRoute = post(DraftInput, async (data) => {
  return grokStructuredJson(
    editorSystem(
      data.language,
      'Draft the opening of a CV for this target role using only the notes. Return {"headline":string,"summary":string,"skills":string[],"bullets":string[]}. The summary is 3 to 4 sentences. Provide 8 to 12 skills and 4 to 6 bullets a reviewer can edit. If the notes do not name an employer, do not invent one.',
    ),
    user(data),
    DraftResult,
    2000,
    0.4,
    (raw) => {
      if (!raw || typeof raw !== "object") return raw;
      const obj = raw as Record<string, unknown>;
      return {
        headline: typeof obj.headline === "string" ? obj.headline.trim().slice(0, 180) : "",
        summary: typeof obj.summary === "string" ? obj.summary.trim().slice(0, 2000) : "",
        skills: cleanStringArray(obj.skills, 24, 120),
        bullets: cleanStringArray(obj.bullets, 8, 400),
      };
    },
  );
});

export const summaryRoute = post(SummaryInput, async (data) => {
  const mode = {
    concise: "Make it shorter and sharper without dropping facts.",
    impact: "Make the contribution clearer. Keep every fact. Use [X] for missing numbers.",
    senior: "Raise the altitude of the language for a more senior reader. Do not add seniority the text does not support.",
    ats: "Keep it readable by a person and include the role's real terms already present in the text. Do not stuff keywords that are not true.",
  }[data.mode];
  return grokStructuredJson(
    editorSystem(data.language, `Rewrite the summary. ${mode} Return {"summary":string}.`),
    user(data),
    SummaryResult,
    1200,
    0.3,
    (raw) => {
      if (!raw || typeof raw !== "object") return raw;
      const obj = raw as Record<string, unknown>;
      return { summary: typeof obj.summary === "string" ? obj.summary.trim().slice(0, 2000) : "" };
    },
  );
});

export const bulletsRoute = post(BulletsInput, async (data) => {
  return grokStructuredJson(
    editorSystem(
      data.language,
      'Rewrite the bullets so each one starts with a concrete action. Provide between 3 and 6 strong bullets. If the notes are empty, suggest 4 responsibilities for the candidate to verify, keeping the tone provisional. Missing metrics MUST be [X%] or [X]. Return ONLY JSON {"bullets":string[]}.',
    ),
    user(data),
    BulletsResult,
    1400,
    0.35,
    (raw) => {
      if (Array.isArray(raw)) return { bullets: cleanStringArray(raw, 8, 400) };
      if (!raw || typeof raw !== "object") return raw;
      const obj = raw as Record<string, unknown>;
      const list = obj.bullets ?? obj.items ?? obj.responsibilities ?? obj.points;
      return { bullets: cleanStringArray(list, 8, 400) };
    },
  );
});

export const skillsRoute = post(SkillsInput, async (data) => {
  return grokStructuredJson(
    editorSystem(
      data.language,
      'Suggest skills for the candidate to consider. These are options, not claims they already have them. Return {"hard":string[],"soft":string[],"extras":string[]}. extras may include Arabic, English business writing, or UAE workplace fluency when the role calls for it. Do not repeat skills already listed.',
    ),
    user(data),
    SkillsResult,
    1200,
    0.4,
    (raw) => {
      if (!raw || typeof raw !== "object") return raw;
      const obj = raw as Record<string, unknown>;
      return {
        hard: cleanStringArray(obj.hard, 12, 120),
        soft: cleanStringArray(obj.soft, 8, 120),
        extras: cleanStringArray(obj.extras, 8, 120),
      };
    },
  );
});

export const translateRoute = post(TranslationInput, async (data) => {
  const text = await grokJson(
    editorSystem(
      data.target,
      "Translate the CV content object. Return ONLY that object with the same keys, array lengths, order, and ids. Keep empty strings empty. Do not add facts. Transliterate personal names with ordinary spelling and keep company names, brands, acronyms, URLs, emails, and phone numbers as given. Use Western digits.",
    ),
    user(data.content),
    3500,
    0.1,
    { fast: true },
  );
  const cleaned = extractJsonText(text);
  try {
    return validateTranslation(data.content, JSON.parse(cleaned), data.digits, data.target);
  } catch (error) {
    if (error instanceof AiError) throw error;
    throw new AiError(502, "unreadable", "The assistant returned an unreadable result. Your CV has not changed; please try again.");
  }
});

export const insightsRoute = post(InsightsInput, async (data) => {
  return grokStructuredJson(
    guidanceSystem(data.language) +
      ' Return ONLY a single JSON object with these exact 4 keys: {"inDemandSkills": string[] (4 to 8 short skill names), "salaryGuidance": string (1 to 2 concise sentences under 500 chars about typical monthly AED salary ranges), "recruiterExpectations": string[] (3 to 5 concrete points UAE hiring managers look for), "hiringTrends": string[] (3 to 5 current UAE hiring observations)}. Every value in salaryGuidance MUST be a plain string.',
    user({ sector: data.sector, role: data.role }),
    InsightsResult,
    1600,
    0.3,
    (raw) => {
      if (!raw || typeof raw !== "object") return raw;
      const obj = raw as Record<string, unknown>;
      const rawSal = obj.salaryGuidance ?? obj.salary ?? obj.salaryRange;
      const salaryGuidance =
        typeof rawSal === "string"
          ? rawSal.trim().slice(0, 700)
          : Array.isArray(rawSal)
            ? rawSal.map(String).join(" ").trim().slice(0, 700)
            : rawSal && typeof rawSal === "object"
              ? Object.values(rawSal).map(String).join(" — ").trim().slice(0, 700)
              : "";
      return {
        inDemandSkills: cleanStringArray(obj.inDemandSkills ?? obj.skills ?? obj.in_demand_skills, 10, 120),
        salaryGuidance,
        recruiterExpectations: cleanStringArray(obj.recruiterExpectations ?? obj.expectations ?? obj.recruiter_expectations, 6, 300),
        hiringTrends: cleanStringArray(obj.hiringTrends ?? obj.trends ?? obj.hiring_trends, 6, 300),
      };
    },
  );
});

export const matchRoute = post(AtsInput, async (data) => {
  return grokStructuredJson(
    editorSystem(
      data.language,
      'Compare the CV to the job description. Return ONLY JSON {"score":0..100,"overview":string,"matchedKeywords":string[],"missingKeywords":string[],"recruiterNotes":string[],"summary":string,"skills":string[],"experience":[{"id":string,"bullets":string[]}]}. Keep every experience id that exists in the CV. Rewrite summary, skills, and experience bullets to align with the job description using ONLY facts already in the CV.',
    ),
    user(data),
    AtsResult,
    2800,
    0.25,
    (raw) => {
      if (!raw || typeof raw !== "object") return raw;
      const obj = raw as Record<string, unknown>;
      const scoreNum = typeof obj.score === "number" ? Math.max(0, Math.min(100, Math.round(obj.score))) : 70;
      return {
        score: scoreNum,
        overview: typeof obj.overview === "string" ? obj.overview.trim().slice(0, 900) : "",
        matchedKeywords: cleanStringArray(obj.matchedKeywords, 24, 80),
        missingKeywords: cleanStringArray(obj.missingKeywords, 24, 80),
        recruiterNotes: cleanStringArray(obj.recruiterNotes, 6, 300),
        summary: typeof obj.summary === "string" ? obj.summary.trim().slice(0, 2000) : "",
        skills: cleanStringArray(obj.skills, 24, 120),
        experience: Array.isArray(obj.experience)
          ? obj.experience
              .filter((e): e is Record<string, unknown> => Boolean(e && typeof e === "object"))
              .slice(0, 50)
              .map((e) => ({
                id: typeof e.id === "string" ? e.id.slice(0, 80) : "",
                bullets: cleanStringArray(e.bullets, 8, 400),
              }))
              .filter((e) => e.id && e.bullets.length > 0)
          : [],
      };
    },
  );
});
