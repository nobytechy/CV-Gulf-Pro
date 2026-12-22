import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { SiteFooter, SiteHeader } from "./SiteHeader";
import { Button } from "./ui/button";
import { postAi } from "../lib/ai-client";
import { publicError } from "../lib/public-error";
import { loadDraftState } from "../lib/drafts";
import { deliverFile } from "../lib/export/download";

const tones = [
  { id: "formal", label: "Formal", blurb: "Traditional Gulf corporate register" },
  { id: "confident", label: "Confident", blurb: "Results-driven, achievement-first" },
  { id: "warm", label: "Warm", blurb: "Personable yet professional" },
  { id: "concise", label: "Concise", blurb: "Short and to the point" },
] as const;
const inputCls = "w-full px-3 py-2 bg-sand-50 border border-navy-900/10 rounded-lg text-sm focus:ring-2 focus:ring-gold-600 focus:border-transparent outline-none";

export function CoverLetter() {
  const cv = useMemo(() => {
    const state = loadDraftState();
    return state.drafts.find((draft) => draft.id === state.activeId)?.cv ?? null;
  }, []);
  const [jobTitle, setJobTitle] = useState(cv?.targetRole ?? "");
  const [company, setCompany] = useState("");
  const [hiringManager, setHiringManager] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [tone, setTone] = useState<(typeof tones)[number]["id"]>("formal");
  const [language, setLanguage] = useState<"en" | "ar">(cv?.cvLanguage ?? "en");
  const [letter, setLetter] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const live = letter.trim()
    ? letter
    : [
        cv?.fullName || "Your name",
        [cv?.email, cv?.phone].filter(Boolean).join(" · "),
        "",
        new Date().toLocaleDateString("en-AE", { day: "numeric", month: "long", year: "numeric" }),
        "",
        hiringManager || "Hiring team",
        company || "Company name",
        "United Arab Emirates",
        "",
        `Application for ${jobTitle || "the role"}`,
        "",
        `Dear ${hiringManager || "Hiring team"},`,
        "",
        `I am writing to apply for the ${jobTitle || "advertised role"}${company ? ` at ${company}` : ""}.`,
        cv?.summary ? `\n${cv.summary}` : "",
        jobDescription.trim() ? `\nI have read the role notes and can speak to the work described.` : "",
      ].join("\n");

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      const body: Record<string, unknown> = {
        language,
        tone,
        emirate: "Dubai",
        jobTitle,
        company,
        hiringManager,
        jobDescription,
        candidate: { fullName: cv?.fullName ?? "", headline: cv?.headline ?? "", summary: cv?.summary ?? "", skills: cv?.skills ?? "", email: cv?.email ?? "", phone: cv?.phone ?? "" },
      };
      if (file) {
        if (file.name.toLowerCase().endsWith(".txt") || file.type.startsWith("text/")) body.jobDescription = `${jobDescription}\n${await file.text()}`;
        else {
          body.mimeType = file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
          body.dataBase64 = await readDataUrl(file);
        }
      }
      const result = await postAi<{ letter: string }>("/api/cv/cover-letter", body);
      setLetter(result.letter);
    } catch (caught) {
      setError(publicError(caught));
    } finally {
      setLoading(false);
    }
  }

  async function download(kind: "pdf" | "docx") {
    const name = cv?.fullName || "Cover-Letter";
    const text = letter.trim() || live;
    const blob = kind === "pdf"
      ? await import("../lib/export/letter-pdf").then(({ generateLetterPdf }) => generateLetterPdf(text, language, name))
      : await import("../lib/export/letter-docx").then(({ generateLetterDocx }) => generateLetterDocx(text, language, name));
    await deliverFile(blob, `${name}-cover-letter.${kind === "pdf" ? "pdf" : "docx"}`);
    toast.success("Your file is downloading.");
  }

  return (
    <div className="min-h-screen bg-sand-50 text-navy-900">
      <SiteHeader>
        <span className="text-xs text-muted-foreground">Cover letter · free</span>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" disabled={!live.trim()} onClick={() => void navigator.clipboard.writeText(letter.trim() || live)}>Copy text</Button>
          <Button size="sm" disabled={!live.trim()} onClick={() => void download("pdf")}>Download PDF</Button>
          <Button size="sm" variant="outline" disabled={!live.trim()} onClick={() => void download("docx")}>Download Word</Button>
        </div>
      </SiteHeader>
      <header className="relative isolate overflow-hidden bg-navy-950 text-sand-50">
        <img src="/images/dubai-difc-parallax.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/75 to-navy-950/80" />
        <div className="relative mx-auto max-w-[1400px] px-6 py-12">
          <p className="text-[11px] font-semibold text-gold-500 uppercase">Free cover letter</p>
          <h1 className="font-display mt-2 text-4xl font-medium md:text-5xl">Write a UAE-ready cover letter in seconds.</h1>
          <p className="mt-3 max-w-2xl text-sand-50/75">We use the CV you built. The page on the right updates as you type. Generate a tailored letter, then edit, copy, or download it free.</p>
        </div>
      </header>
      <div className="mx-auto grid max-w-[1400px] items-start gap-8 px-6 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="space-y-6">
          <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
            <h2 className="font-display text-lg font-medium">Your CV</h2>
            <p className="mt-1 text-xs text-navy-900/60">{cv?.fullName ? `Using: ${cv.fullName} — ${cv.headline}` : "No saved CV found. Build one first."}</p>
            <Link to="/builder" className="text-xs font-semibold text-gold-700">{cv?.fullName ? "Edit CV" : "Build CV"}</Link>
          </section>
          <section className="space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
            <h2 className="font-display text-lg font-medium">Target role</h2>
            <label className="block space-y-1.5"><span className="text-[10px] font-bold tracking-wider text-navy-900/60 uppercase">Job title</span><input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} className={inputCls} placeholder="Senior Operations Manager" /></label>
            <label className="block space-y-1.5"><span className="text-[10px] font-bold tracking-wider text-navy-900/60 uppercase">Company</span><input value={company} onChange={(e) => setCompany(e.target.value)} className={inputCls} placeholder="Emirates Group" /></label>
            <label className="block space-y-1.5"><span className="text-[10px] font-bold tracking-wider text-navy-900/60 uppercase">Hiring manager</span><input value={hiringManager} onChange={(e) => setHiringManager(e.target.value)} className={inputCls} /></label>
            <label className="block space-y-1.5"><span className="text-[10px] font-bold tracking-wider text-navy-900/60 uppercase">Job description</span><textarea rows={5} value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} className={inputCls + " resize-none"} placeholder="Paste the posting or key requirements." /></label>
            <label className="block space-y-1.5"><span className="text-[10px] font-bold tracking-wider text-navy-900/60 uppercase">Or upload a file</span><input type="file" accept=".txt,.pdf,.docx,text/plain,application/pdf" className={inputCls} onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
            <div className="flex gap-2">
              <Button size="sm" variant={language === "en" ? "secondary" : "ghost"} onClick={() => setLanguage("en")}>English</Button>
              <Button size="sm" variant={language === "ar" ? "secondary" : "ghost"} onClick={() => setLanguage("ar")}>العربية</Button>
            </div>
          </section>
          <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
            <h2 className="font-display text-lg font-medium">Tone</h2>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {tones.map((item) => (
                <button key={item.id} type="button" onClick={() => setTone(item.id)} className={`rounded-lg border p-3 text-start ${tone === item.id ? "border-gold-600 bg-gold-600/5 ring-1 ring-gold-600/40" : "border-navy-900/10"}`}>
                  <div className="text-sm font-semibold">{item.label}</div>
                  <p className="mt-1 text-[11px] text-navy-900/60">{item.blurb}</p>
                </button>
              ))}
            </div>
          </section>
          <Button className="h-auto w-full rounded-xl bg-navy-900 py-3.5 text-sm font-semibold text-sand-50" disabled={loading || !jobTitle.trim() || !company.trim() || (!jobDescription.trim() && !file)} onClick={() => void generate()}>
            {loading ? "Writing your letter…" : letter ? "Regenerate with these settings" : "Generate cover letter"}
          </Button>
          {error && <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div>}
        </div>
        <div className="lg:sticky lg:top-24">
          <article dir={language === "ar" ? "rtl" : "ltr"} lang={language} className="document-preview min-h-[600px] bg-white p-6 font-serif text-[13px] leading-relaxed shadow-2xl ring-1 ring-border sm:p-14">
            {letter ? (
              <textarea aria-label="Cover letter" className="min-h-[560px] w-full resize-none border-0 bg-transparent font-serif leading-relaxed whitespace-pre-wrap outline-none" value={letter} onChange={(event) => setLetter(event.target.value)} />
            ) : (
              <div className="whitespace-pre-wrap">{live}</div>
            )}
          </article>
          <p className="mt-4 text-[11px] font-semibold text-navy-900/50 uppercase">The letter updates as you type</p>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}

function readDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("read"));
    reader.readAsDataURL(file);
  });
}
