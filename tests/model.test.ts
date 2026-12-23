import { describe, expect, test } from "vitest";
import { parseAiJson, validateTranslation, INSIGHT_DISCLAIMER, InsightsResult, SummaryResult } from "../src/lib/ai-schemas";
import { BuilderCvSchema, blankCv, readStoredCv, templateIds } from "../src/lib/builder-model";
import { canonicalValue, documentValue, resolveOption } from "../src/lib/options";
import { route } from "../server/router";
import { englishCv } from "./cv-export-fixtures";

describe("CV draft recovery", () => {
  test("malformed arrays do not reach the preview", () => {
    expect(readStoredCv('{"experience":null}')).toBeNull();
    expect(readStoredCv('{"languages":"English"}')).toBeNull();
    expect(readStoredCv("not json")).toBeNull();
  });

  test("drafts preserve UAE details, photos and every template", () => {
    for (const template of templateIds) {
      const cv = BuilderCvSchema.parse({
        fullName: "Amina",
        visaStatus: "Golden Visa",
        photoUrl: "data:image/png;base64,example",
        template,
      });
      expect(readStoredCv(JSON.stringify(cv))).toEqual(cv);
    }
  });

  test("legacy template names map onto Classic, Modern, and Creative", () => {
    expect(BuilderCvSchema.parse({ template: "corporate" }).template).toBe("classic");
    expect(BuilderCvSchema.parse({ template: "public" }).template).toBe("classic");
    expect(BuilderCvSchema.parse({ template: "ats" }).template).toBe("classic");
    expect(BuilderCvSchema.parse({ template: "modern" }).template).toBe("modern");
    expect(BuilderCvSchema.parse({ template: "dubai" }).template).toBe("modern");
    expect(BuilderCvSchema.parse({ template: "difc" }).template).toBe("creative");
    expect(BuilderCvSchema.safeParse({ template: "neon" }).success).toBe(false);
    expect(blankCv().template).toBe("classic");
  });
});

describe("canonical UAE fields", () => {
  test("Arabic and English labels resolve to the same key", () => {
    expect(resolveOption("Golden Visa")?.key).toBe("golden");
    expect(resolveOption("الإقامة الذهبية")?.key).toBe("golden");
    expect(resolveOption("golden")?.key).toBe("golden");
    expect(resolveOption("UAE National")?.key).toBe("emirati");
    expect(resolveOption("مواطن إماراتي")?.key).toBe("emirati");
    expect(resolveOption("1 month")?.key).toBe("1m");
    expect(resolveOption("شهر")?.key).toBe("1m");
    expect(canonicalValue("Freelance Permit")).toBe("Freelance Permit");
    expect(documentValue("emirati", "ar")).toBe("مواطن إماراتي");
    expect(documentValue("emirati", "en")).toBe("Emirati / UAE National");
    expect(documentValue("Negotiable", "ar")).toBe("Negotiable");
  });
});

describe("AI result guards", () => {
  test("translation keeps structure and can present Arabic-Indic digits", () => {
    const source = englishCv.content.en;
    const output = {
      ...source,
      fullName: "زايد",
      summary: "انظر https://adnoc.ae/12 ثم 3 سنوات",
    };
    const result = validateTranslation(source, output, "indic", "ar");
    expect(result.experience.map((item) => item.id)).toEqual(source.experience.map((item) => item.id));
    expect(result.summary).toContain("https://adnoc.ae/12");
    expect(result.summary).toContain("٣");
    expect(() => validateTranslation(source, { ...output, experience: [] }, "western", "ar")).toThrow(/structure|original/i);
  });

  test("fenced JSON is accepted and insight extras are not kept as facts", () => {
    const parsed = parseAiJson('```json\n{"summary":"Ready"}\n```', SummaryResult);
    expect(parsed.summary).toBe("Ready");
    const guidance = InsightsResult.parse({
      inDemandSkills: ["Arabic", "IFRS", "Stakeholder reporting"],
      salaryGuidance: "Illustrative only: often discussed around AED 25,000–40,000 a month, and this is not a survey.",
      recruiterExpectations: ["Visa status is usually asked early.", "Notice period is on the first screen."],
      hiringTrends: ["Teams still hire bilingual finance managers.", "Hybrid DIFC days remain common."],
      sources: ["Invented report 2026"],
      yoySalaryChangePct: 12,
    });
    expect(guidance).not.toHaveProperty("sources");
    expect(guidance).not.toHaveProperty("yoySalaryChangePct");
    expect(INSIGHT_DISCLAIMER.en).toMatch(/not a verified salary survey/i);
    expect(INSIGHT_DISCLAIMER.ar.length).toBeGreaterThan(20);
  });
});

describe("API routes", () => {
  test("health does not reveal a key", async () => {
    const response = await route(new Request("http://local/api/health"));
    const body = (await response.json()) as {
      ok: boolean;
      aiConfigured: boolean;
      firecrawlConfigured: boolean;
      paynowConfigured: boolean;
      whatsappConfigured: boolean;
      storageConfigured: boolean;
      key?: string;
    };
    expect(body.ok).toBe(true);
    expect(typeof body.aiConfigured).toBe("boolean");
    expect(typeof body.firecrawlConfigured).toBe("boolean");
    expect(typeof body.paynowConfigured).toBe("boolean");
    expect(typeof body.whatsappConfigured).toBe("boolean");
    expect(typeof body.storageConfigured).toBe("boolean");
    expect(body.key).toBeUndefined();
    expect(JSON.stringify(body)).not.toMatch(/sk_|PAYNOW_INTEGRATION_KEY|WHATSAPP_ACCESS_TOKEN/);
  });

  test("draft validation fails before calling the model", async () => {
    const response = await route(
      new Request("http://local/api/cv/draft", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ role: "" }),
      }),
    );
    expect(response.status).toBe(400);
    const body = (await response.json()) as { code: string };
    expect(body.code).toBe("invalid");
  });

  test("old demo checkout is gone; price and tool switches come from settings", async () => {
    const legacy = await route(new Request("http://local/api/checkout/create-session", { method: "POST", body: "{}" }));
    expect(legacy.status).toBe(404);
    const response = await route(new Request("http://local/api/settings"));
    expect(response.status).toBe(200);
    const body = (await response.json()) as { priceUsd: string; priceLabel: string; tools: Record<string, string> };
    expect(body.priceUsd).toBe("13.50");
    expect(body.priceLabel).toBe("49 AED");
    expect(body.tools.cv_download).toBe("paid");
    expect(body.tools.mock_interview).toBe("paid");
    expect(body.tools.cv_ai).toBe("free");
  });

  test("job search does not invent listings when Firecrawl is unset", async () => {
    const previous = process.env.FIRECRAWL_API_KEY;
    delete process.env.FIRECRAWL_API_KEY;
    try {
      const response = await route(
        new Request("http://local/api/jobs/search", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ role: "Finance Manager" }),
        }),
      );
      const body = (await response.json()) as { mode: string; firecrawlConfigured: boolean; jobs: unknown[] };
      expect(body.firecrawlConfigured).toBe(false);
      expect(body.mode).toBe("setup");
      expect(body.jobs).toEqual([]);
    } finally {
      if (previous) process.env.FIRECRAWL_API_KEY = previous;
    }
  });

  test("a missing AI key is a clear error", async () => {
    const previous = process.env.XAI_API_KEY;
    delete process.env.XAI_API_KEY;
    try {
      const response = await route(
        new Request("http://local/api/cv/draft", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ role: "Finance Manager", language: "en" }),
        }),
      );
      expect(response.status).toBe(503);
      const body = (await response.json()) as { code: string; error: string };
      expect(body.code).toBe("missing_key");
      expect(body.error).toMatch(/XAI_API_KEY/);
    } finally {
      if (previous) process.env.XAI_API_KEY = previous;
    }
  });
});
