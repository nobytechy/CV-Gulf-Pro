import { uid } from "../src/lib/builder-model.js";
import { AiError, ParsedCvSchema, ParseInput, parseAiJson } from "../src/lib/ai-schemas.js";
import { canonicalValue } from "../src/lib/options.js";
import { extractUpload } from "./extract.js";
import { grokJson } from "./grok.js";
import { post } from "./http.js";
import { editorSystem } from "./prompts.js";

export const parseRoute = post(ParseInput, async (data) => {
  const raw = data.text?.trim()
    ? data.text.trim()
    : await extractUpload(data.mimeType, data.dataBase64 ?? "");
  const source = raw.replace(/\u0000/g, "").trim().slice(0, 40_000);
  if (source.length < 20) {
    throw new AiError(422, "no_cv_text", "No readable CV text was found. Paste the text, or upload a text-based PDF or Word file.");
  }
  const text = await grokJson(
    editorSystem(
      data.language,
      'Extract one CV into JSON with keys fullName, headline, email, phone, linkedin, portfolio, location, nationality, visaStatus, drivingLicense, noticePeriod, availability, dateOfBirth, emiratesId, summary, skills (string array), experience (array of {title, company, period, bullets}), education (array of {degree, school, year}), languages (array of {name, level}). Use empty strings and empty arrays for anything missing. Do not invent facts. If an Emirates ID appears, put it only in emiratesId. Write prose in the requested language and keep names, companies, emails, phones, and URLs as printed.',
    ),
    source,
    3500,
    0.1,
  );
  const parsed = parseAiJson(text, ParsedCvSchema);
  const content = {
    fullName: clean(parsed.fullName),
    headline: clean(parsed.headline),
    location: clean(parsed.location),
    nationality: clean(parsed.nationality),
    visaStatus: canonicalValue(clean(parsed.visaStatus)),
    drivingLicense: canonicalValue(clean(parsed.drivingLicense)),
    noticePeriod: canonicalValue(clean(parsed.noticePeriod)),
    availability: clean(parsed.availability),
    summary: clean(parsed.summary),
    skills: parsed.skills.map(clean).filter(Boolean).join(", "),
    experience: parsed.experience
      .map((item) => ({
        id: uid(),
        title: clean(item.title),
        company: clean(item.company),
        period: clean(item.period),
        bullets: item.bullets.map(clean).filter(Boolean).join("\n"),
      }))
      .filter((item) => item.title || item.company || item.bullets)
      .slice(0, 20),
    education: parsed.education
      .map((item) => ({
        id: uid(),
        degree: clean(item.degree),
        school: clean(item.school),
        year: clean(item.year),
      }))
      .filter((item) => item.degree || item.school)
      .slice(0, 12),
    languages: parsed.languages
      .map((item) => ({
        id: uid(),
        name: canonicalValue(clean(item.name)),
        level: canonicalValue(clean(item.level)),
      }))
      .filter((item) => item.name)
      .slice(0, 12),
  };
  if (!content.fullName && !content.summary && content.experience.length === 0) {
    throw new AiError(422, "no_cv_text", "No readable CV was found in that file. Paste the text instead.");
  }
  return {
    content,
    identity: {
      email: clean(parsed.email),
      phone: clean(parsed.phone),
      linkedin: clean(parsed.linkedin),
      portfolio: clean(parsed.portfolio),
      dateOfBirth: clean(parsed.dateOfBirth),
      emiratesId: clean(parsed.emiratesId),
    },
  };
});

function clean(value: string) {
  const trimmed = value.trim();
  if (/^(n\/a|none|null|undefined|-|—)$/i.test(trimmed)) return "";
  return trimmed;
}
