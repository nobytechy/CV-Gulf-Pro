import { useEffect, useRef, useState, type ReactNode } from "react";
import { Languages, LoaderCircle, Plus, Sparkles, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog";
import { postAi } from "../lib/ai-client";
import { publicError } from "../lib/public-error";
import { hasContent, type CV, type CvContent } from "../lib/builder-model";

import { suggestSector, uaeSectors } from "../lib/options";
import { SectorPicker } from "./SectorPicker";
const field = "w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground";
const summaryModes = ["More concise", "More impactful", "More senior", "ATS-optimised"] as const;
const modeKey = { "More concise": "concise", "More impactful": "impact", "More senior": "senior", "ATS-optimised": "ats" } as const;

export function AiNote() {
  return <p className="mt-2 text-xs text-muted-foreground">AI-generated — review before sending</p>;
}

function useAiRun() {
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const run = async (task: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await task();
    } catch (error) {
      toast.error(publicError(error));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  return { busy, run };
}

function AiButton({ busy, children, onClick, disabled = false }: { busy: boolean; children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <Button variant="outline" size="sm" disabled={busy || disabled} onClick={onClick}>
      {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
      {busy ? "Working…" : children}
    </Button>
  );
}

function Review({ title, before, after, language, accept, retry, discard }: { title: string; before: string; after: string; language: "en" | "ar"; accept: () => void; retry: () => void; discard: () => void }) {
  return (
    <Dialog open onOpenChange={(open) => { if (!open) discard(); }}>
      <DialogContent className="max-h-[85dvh] max-w-3xl overflow-y-auto">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>Review the proposed changes before applying them.</DialogDescription>
        <div className="mt-4 grid gap-4 sm:grid-cols-2" dir={language === "ar" ? "rtl" : "ltr"}>
          <div><h4 className="font-semibold">Before</h4><p className="mt-2 whitespace-pre-wrap text-sm">{before || "—"}</p></div>
          <div><h4 className="font-semibold">After</h4><p className="mt-2 whitespace-pre-wrap text-sm">{after}</p></div>
        </div>
        <AiNote />
        <p className="text-xs text-muted-foreground">Fill in [X] and [X%] only with your actual results.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={accept}>Accept</Button>
          <Button variant="outline" onClick={retry}>Try again</Button>
          <Button variant="ghost" onClick={discard}>Discard</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function contentText(content: CvContent) {
  return [content.fullName, content.headline, content.location, content.nationality, content.visaStatus, content.drivingLicense, content.noticePeriod, content.availability, content.summary, content.skills, ...content.experience.map((row) => `${row.title}\n${row.company} · ${row.period}\n${row.bullets}`), ...content.education.map((row) => `${row.degree}\n${row.school} · ${row.year}`), ...content.languages.map((row) => `${row.name}: ${row.level}`)].filter(Boolean).join("\n\n");
}

export function TranslationCard({ cv, apply }: { cv: CV; apply: (patch: Partial<CV>) => void }) {
  const { busy, run } = useAiRun();
  const [digits, setDigits] = useState<"western" | "indic">("western");
  const [review, setReview] = useState<{ result: CvContent; target: "en" | "ar" } | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [applied, setApplied] = useState(false);
  const empty = !hasContent(cv.content[cv.cvLanguage]);
  const source = empty ? (cv.cvLanguage === "ar" ? "en" : "ar") : cv.cvLanguage;
  const target = source === "en" ? "ar" : "en";
  const go = () => {
    void run(async () => {
      const result = await postAi<CvContent>("/api/cv/translate", { content: cv.content[source], source, target, digits });
      setReview({ result, target });
    });
  };
  const accept = () => {
    if (!review) return;
    apply({ content: { ...cv.content, [review.target]: review.result }, cvLanguage: review.target });
    setReview(null);
    setConfirm(false);
    setApplied(true);
  };
  return (
    <section className="space-y-3 border-b border-border px-2 py-5 sm:px-6">
      <h3 className="flex items-center gap-2 font-semibold"><Languages className="size-4" />{empty ? `Your ${cv.cvLanguage === "ar" ? "Arabic" : "English"} CV is empty` : "CV translation"}</h3>
      <div className="flex flex-wrap gap-3">
        <AiButton busy={busy} disabled={!hasContent(cv.content[source])} onClick={go}>Translate my {source === "en" ? "English CV to Arabic" : "Arabic CV to English"} with AI</AiButton>
        {target === "ar" && (
          <select aria-label="Arabic digits" className={field + " max-w-52"} value={digits} onChange={(event) => setDigits(event.target.value as "western" | "indic")}>
            <option value="western">Western digits (0–9)</option>
            <option value="indic">Arabic-Indic digits (٠–٩)</option>
          </select>
        )}
      </div>
      {busy && <p role="status" className="text-sm text-muted-foreground">Translating the whole CV… Your original is kept.</p>}
      {applied && <AiNote />}
      {review && (
        <Review
          title="Review translated CV"
          language={review.target}
          before={contentText(cv.content[review.target])}
          after={contentText(review.result)}
          accept={() => (hasContent(cv.content[review.target]) ? setConfirm(true) : accept())}
          retry={() => { setReview(null); go(); }}
          discard={() => setReview(null)}
        />
      )}
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogTitle>Replace existing translation?</DialogTitle>
          <DialogDescription>The {review?.target === "ar" ? "Arabic" : "English"} content will be replaced. The source CV stays unchanged.</DialogDescription>
          <div className="mt-4 flex gap-2">
            <Button onClick={accept}>Replace translated content</Button>
            <Button variant="outline" onClick={() => setConfirm(false)}>Keep existing content</Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

export function SummaryTool({ cv, apply }: { cv: CV; apply: (summary: string) => void }) {
  const { busy, run } = useAiRun();
  const [mode, setMode] = useState<(typeof summaryModes)[number]>("More impactful");
  const [result, setResult] = useState<{ before: string; after: string } | null>(null);
  const [applied, setApplied] = useState(false);
  const go = () => {
    void run(async () => {
      const before = cv.summary;
      const response = await postAi<{ summary: string }>("/api/cv/summary", { summary: before, mode: modeKey[mode], role: cv.headline, language: cv.cvLanguage });
      setResult({ before, after: response.summary });
    });
  };
  return (
    <div className="mb-3 space-y-2">
      <div className="flex flex-wrap gap-2">
        <select aria-label="Summary rewrite style" value={mode} className={field + " max-w-48"} onChange={(event) => setMode(event.target.value as typeof mode)}>
          {summaryModes.map((item) => <option key={item}>{item}</option>)}
        </select>
        <AiButton busy={busy} disabled={!cv.summary.trim()} onClick={go}>Improve with AI</AiButton>
      </div>
      {applied && <AiNote />}
      {result && <Review title="Review summary" language={cv.cvLanguage} before={result.before} after={result.after} accept={() => { apply(result.after); setApplied(true); setResult(null); }} retry={() => { setResult(null); go(); }} discard={() => setResult(null)} />}
    </div>
  );
}

export function BulletsTool({ language, role, apply }: { language: "en" | "ar"; role: CvContent["experience"][number]; apply: (bullets: string) => void }) {
  const { busy, run } = useAiRun();
  const [result, setResult] = useState<{ before: string; after: string } | null>(null);
  const [applied, setApplied] = useState(false);
  const go = () => {
    void run(async () => {
      const before = role.bullets;
      const response = await postAi<{ bullets: string[] }>("/api/cv/bullets", { title: role.title, company: role.company, bullets: role.bullets, language });
      setResult({ before, after: response.bullets.join("\n") });
    });
  };
  return (
    <div>
      <AiButton busy={busy} disabled={!role.title.trim()} onClick={go}>{role.bullets.trim() ? "Improve bullets" : "Generate bullets"}</AiButton>
      {applied && <AiNote />}
      {result && <Review title="Review experience bullets" language={language} before={result.before} after={result.after} accept={() => { apply(result.after); setApplied(true); setResult(null); }} retry={() => { setResult(null); go(); }} discard={() => setResult(null)} />}
    </div>
  );
}

export function SkillsTool({ cv, apply }: { cv: CV; apply: (skills: string) => void }) {
  const { busy, run } = useAiRun();
  const [result, setResult] = useState<{ hard: string[]; soft: string[]; extras: string[] } | null>(null);
  const go = () => {
    void run(async () => setResult(await postAi("/api/cv/skills", { role: cv.headline || "Professional", summary: cv.summary, existing: cv.skills, language: cv.cvLanguage })));
  };
  const existing = cv.skills.split(/[,،\n]/).map((item) => item.trim()).filter(Boolean);
  return (
    <div className="mb-3 space-y-3">
      <AiButton busy={busy} disabled={!cv.headline.trim()} onClick={go}>Suggest skills</AiButton>
      {result && (
        <div dir={cv.cvLanguage === "ar" ? "rtl" : "ltr"}>
          {(["hard", "soft", "extras"] as const).map((group) => (
            <div key={group} className="mb-3">
              <h4 className="mb-2 text-xs font-semibold">{group === "hard" ? "Hard skills" : group === "soft" ? "Soft skills" : "UAE-relevant extras"}</h4>
              <div className="flex flex-wrap gap-2">
                {result[group].map((skill) => (
                  <Button key={skill} variant="outline" size="sm" className="h-auto max-w-full whitespace-normal" disabled={existing.includes(skill)} onClick={() => apply([...existing, skill].join(", "))}><Plus className="size-3 shrink-0" />{skill}</Button>
                ))}
              </div>
            </div>
          ))}
          <AiNote />
        </div>
      )}
    </div>
  );
}

type DraftShape = { headline: string; summary: string; skills: string[]; bullets: string[] };

export function AiDraftCard({ cv, apply }: { cv: CV; apply: (patch: Partial<CV>) => void }) {
  const { busy, run } = useAiRun();
  const [role, setRole] = useState(cv.headline);
  const [industry, setIndustry] = useState(cv.sector || suggestSector(cv.headline)?.en || uaeSectors[0]!.en);
  const [sectorManual, setSectorManual] = useState(false);
  const [years, setYears] = useState("");
  const [seniority, setSeniority] = useState("Senior");
  const [keywords, setKeywords] = useState("");
  const [result, setResult] = useState<DraftShape | null>(null);
  const [parts, setParts] = useState(["headline", "summary", "skills", "bullets"]);
  const [applied, setApplied] = useState(false);
  useEffect(() => {
    if (sectorManual) return;
    const match = suggestSector(role);
    if (match) setIndustry(match.en);
  }, [role, sectorManual]);
  const go = () => {
    void run(async () => setResult(await postAi<DraftShape>("/api/cv/draft", { role, sector: industry, years, seniority, notes: keywords, language: cv.cvLanguage })));
  };
  const accept = () => {
    if (!result) return;
    const patch: Partial<CV> = {};
    if (parts.includes("headline")) patch.headline = result.headline;
    if (parts.includes("summary")) patch.summary = result.summary;
    if (parts.includes("skills")) patch.skills = result.skills.join(", ");
    if (parts.includes("bullets")) {
      patch.experience = cv.experience.length
        ? cv.experience.map((row, index) => (index === 0 ? { ...row, bullets: result.bullets.join("\n") } : row))
        : [{ id: crypto.randomUUID(), title: role, company: "", period: "", bullets: result.bullets.join("\n") }];
    }
    apply(patch);
    setApplied(true);
    setResult(null);
  };
  return (
    <section className="space-y-4 border-b border-border px-2 py-6 sm:px-6">
      <h3 className="flex items-center gap-2 font-display text-xl"><Sparkles className="size-5" />Draft with AI</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <input aria-label="Target role" className={field} value={role} onChange={(event) => setRole(event.target.value)} placeholder="Target role" />
        <SectorPicker value={industry} jobTitle={role} onManual={() => setSectorManual(true)} onChange={setIndustry} />
        <input aria-label="Years of experience" className={field} value={years} onChange={(event) => setYears(event.target.value)} placeholder="Years of experience" />
        <select aria-label="Seniority" className={field} value={seniority} onChange={(event) => setSeniority(event.target.value)}>{["Entry level", "Mid-level", "Senior", "Manager", "Director", "Executive"].map((item) => <option key={item}>{item}</option>)}</select>
      </div>
      <textarea aria-label="Key achievements notes" className={field} value={keywords} onChange={(event) => setKeywords(event.target.value)} placeholder="Key achievements and facts" />
      <AiButton busy={busy} disabled={!role.trim()} onClick={go}>Draft with AI</AiButton>
      {applied && <AiNote />}
      {result && (
        <Dialog open onOpenChange={(open) => { if (!open) setResult(null); }}>
          <DialogContent className="max-h-[85dvh] max-w-2xl overflow-y-auto">
            <DialogTitle>Choose draft sections</DialogTitle>
            <DialogDescription>Only selected sections will be applied.</DialogDescription>
            {(["headline", "summary", "skills", "bullets"] as const).map((part) => (
              <div key={part} className="mt-3">
                <label className="flex gap-2 font-semibold capitalize"><input type="checkbox" checked={parts.includes(part)} onChange={(event) => setParts((current) => event.target.checked ? [...current, part] : current.filter((item) => item !== part))} />{part}</label>
                <p dir={cv.cvLanguage === "ar" ? "rtl" : "ltr"} className="mt-2 whitespace-pre-wrap text-sm">{Array.isArray(result[part]) ? result[part].join("\n") : result[part]}</p>
              </div>
            ))}
            <AiNote />
            <div className="mt-4 flex flex-wrap gap-2">
              <Button disabled={!parts.length} onClick={accept}>Apply selected parts</Button>
              <Button variant="outline" onClick={() => { setResult(null); go(); }}>Try again</Button>
              <Button variant="ghost" onClick={() => setResult(null)}>Discard</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}

export function AtsTool({ cv, apply }: { cv: CV; apply: (patch: Partial<CV>) => void }) {
  const { busy, run } = useAiRun();
  const [job, setJob] = useState("");
  const [result, setResult] = useState<{ score: number; overview: string; matchedKeywords: string[]; missingKeywords: string[]; summary: string; skills: string[]; experience: { id: string; bullets: string[] }[] } | null>(null);
  const go = () => {
    void run(async () => {
      setResult(await postAi("/api/cv/match", { content: cv.content[cv.cvLanguage], jobDescription: job, role: cv.headline, language: cv.cvLanguage }));
    });
  };
  return (
    <section className="space-y-3 border-b border-border px-2 py-6 sm:px-6">
      <h3 className="font-display text-xl">Match a job description</h3>
      <textarea aria-label="Job description" className={field} rows={5} value={job} onChange={(event) => setJob(event.target.value)} placeholder="Paste the job description" />
      <AiButton busy={busy} disabled={job.trim().length < 20} onClick={go}>Match this job</AiButton>
      {result && (
        <div className="space-y-3 rounded-xl bg-sand-50 p-4 text-sm" dir={cv.cvLanguage === "ar" ? "rtl" : "ltr"}>
          <p className="font-display text-3xl">{result.score}</p>
          <p>{result.overview}</p>
          <p><span className="font-semibold">Covered: </span>{result.matchedKeywords.join(", ")}</p>
          <p><span className="font-semibold">Missing: </span>{result.missingKeywords.join(", ")}</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => apply({ summary: result.summary })}>Use summary</Button>
            <Button size="sm" variant="outline" onClick={() => apply({ skills: result.skills.join(", ") })}>Use skills</Button>
            <Button size="sm" variant="outline" onClick={() => apply({ experience: cv.experience.map((item) => { const next = result.experience.find((row) => row.id === item.id); return next ? { ...item, bullets: next.bullets.join("\n") } : item; }) })}>Use bullets</Button>
          </div>
          <AiNote />
        </div>
      )}
    </section>
  );
}

export function CvImport({ cv, apply }: { cv: CV; apply: (patch: Partial<CV>) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const { busy, run } = useAiRun();
  const [result, setResult] = useState<Partial<CV> | null>(null);
  const [applied, setApplied] = useState(false);
  const upload = (file: File) => {
    void run(async () => {
      if (file.size > 3_500_000) throw Object.assign(new Error("large"), { code: "too_large" });
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("read"));
        reader.readAsDataURL(file);
      });
      const mimeType = file.name.toLowerCase().endsWith(".pdf")
        ? "application/pdf"
        : file.name.toLowerCase().endsWith(".docx")
          ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          : "text/plain";
      const parsed = await postAi<{ content: CvContent; identity: { email: string; phone: string; linkedin: string } }>("/api/cv/parse", {
        language: cv.cvLanguage,
        mimeType,
        dataBase64,
        ...(mimeType === "text/plain" ? { text: await file.text() } : {}),
      });
      setResult({ ...parsed.content, email: parsed.identity.email, phone: parsed.identity.phone, linkedin: parsed.identity.linkedin });
    });
  };
  return (
    <section className="space-y-2 px-2 sm:px-6">
      <Button variant="outline" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Upload className="size-4" />}
        {busy ? "Reading CV…" : "Import existing CV with AI"}
      </Button>
      <input ref={input} aria-label="Existing CV file" type="file" accept=".pdf,.docx,.txt,application/pdf,text/plain" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) upload(file); event.target.value = ""; }} />
      {applied && <AiNote />}
      {result && (
        <Review
          title="Review imported CV"
          language={cv.cvLanguage}
          before={contentText(cv.content[cv.cvLanguage])}
          after={contentText({ ...cv.content[cv.cvLanguage], ...result, experience: result.experience ?? [], education: result.education ?? [], languages: result.languages ?? [] })}
          accept={() => { apply(result); setResult(null); setApplied(true); }}
          retry={() => { setResult(null); input.current?.click(); }}
          discard={() => setResult(null)}
        />
      )}
    </section>
  );
}
