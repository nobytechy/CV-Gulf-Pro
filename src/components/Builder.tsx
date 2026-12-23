import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useSearchParams } from "react-router-dom";
import { ChevronDown, Download, FileDown, FileText, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "./SiteHeader";
import { Button } from "./ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { AiDraftCard, AtsTool, BulletsTool, CvImport, SkillsTool, SummaryTool, TranslationCard } from "./CvAiTools";
import { MembershipModal } from "./MembershipModal";
import { SectorPicker } from "./SectorPicker";
import { MemberTools } from "./MemberTools";
import { cvFilename, labels, lines, personalDetails } from "../lib/cv-document";
import { deliverFile, exportPhoto, pngBytesToDataUrl } from "../lib/export/download";
import { patchCv, type CV, type TemplateId } from "../lib/builder-model";
import { useDrafts } from "../lib/drafts";
import { savedCvRecord, upsertSavedCv } from "../lib/library";
import { useAuth } from "../lib/session";
import { toolGate, useSiteSettings } from "../lib/site-settings";
import { documentValue, drivingOptions, noticeOptions, resolveOption, suggestSector, visaOptions } from "../lib/options";

const inputCls = "w-full px-3 py-2 bg-sand-50 border border-navy-900/10 rounded-lg text-sm focus:ring-2 focus:ring-gold-600 focus:border-transparent outline-none";
const templates: { id: TemplateId; label: string }[] = [
  { id: "classic", label: "Classic" },
  { id: "modern", label: "Modern" },
  { id: "creative", label: "Creative" },
];

export function Builder() {
  const drafts = useDrafts();
  const cv = drafts.active.cv;
  const [params] = useSearchParams();
  const [exporting, setExporting] = useState<"pdf" | "docx" | null>(null);
  const auth = useAuth();
  const siteSettings = useSiteSettings();
  const [payOpen, setPayOpen] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [payBusy, setPayBusy] = useState(false);
  const [pending, setPending] = useState<"pdf" | "docx" | null>(null);
  const lock = useRef(false);
  const libraryId = useRef(crypto.randomUUID());
  const [autoSave, setAutoSave] = useState(false);
  const [saveNote, setSaveNote] = useState<string | null>(null);
  const applied = useRef(false);
  const sectorManual = useRef(false);

  useEffect(() => {
    if (!autoSave || !auth.user) return;
    const handle = window.setTimeout(() => {
      void upsertSavedCv(savedCvRecord(auth.user!.email, cv, cv.fullName || "Untitled CV", libraryId.current)).then(() => setSaveNote("Saved to your dashboard."));
    }, 1200);
    return () => window.clearTimeout(handle);
  }, [autoSave, auth.user, cv]);

  useEffect(() => {
    if (applied.current) return;
    const requested = params.get("template");
    if (requested === "classic" || requested === "modern" || requested === "creative") {
      applied.current = true;
      drafts.updateCv(patchCv(cv, { template: requested }));
    }
  }, [params, cv, drafts]);

  const update = <K extends keyof CV>(key: K, value: CV[K]) => drafts.updateCv(patchCv(cv, { [key]: value }));

  useEffect(() => {
    if (sectorManual.current) return;
    const match = suggestSector(cv.headline);
    if (match && cv.sector !== match.en) update("sector", match.en);
  }, [cv.headline, cv.sector, update]);

  async function runDownload(format: "pdf" | "docx") {
    if (lock.current) return;
    lock.current = true;
    setExporting(format);
    try {
      const photo = cv.showPhoto && cv.photoUrl ? await exportPhoto(cv.photoUrl) : undefined;
      const blob = format === "pdf"
        ? await import("../lib/export/cv-pdf").then(({ generateCvPdf }) => generateCvPdf(cv, undefined, photo ? pngBytesToDataUrl(photo) : undefined))
        : await import("../lib/export/cv-docx").then(({ generateCvDocx }) => generateCvDocx(cv, undefined, photo));
      await deliverFile(blob, cvFilename(cv, format));
      toast.success("Your file is downloading.");
    } catch {
      toast.error("Your CV could not be downloaded. Try again, or turn off the photo and retry.");
    } finally {
      setExporting(null);
      lock.current = false;
    }
  }

  function download(format: "pdf" | "docx") {
    if (toolGate(siteSettings, "cv_download", auth.user)) {
      setPayError(null);
      setPending(format);
      setPayOpen(true);
      return;
    }
    void runDownload(format);
  }

  async function confirmAccess(input: { mode: "signup" | "login" | "unlock"; name: string; email: string; password: string }) {
    setPayBusy(true);
    setPayError(null);
    try {
      let current = auth.user;
      if (input.mode === "signup") current = await auth.signup({ name: input.name, email: input.email, password: input.password });
      if (input.mode === "login") current = await auth.login({ email: input.email, password: input.password });
      // Goes to PayNow only when downloads are Paid; unlock() never returns while redirecting.
      if (toolGate(siteSettings, "cv_download", current)) await auth.unlock();
      setPayOpen(false);
      const format = pending;
      setPending(null);
      if (format) await runDownload(format);
    } catch (caught) {
      setPayError(caught instanceof Error ? caught.message : "Please try again.");
    } finally {
      setPayBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-sand-50 text-navy-900">
      <SiteHeader>
        <div className="flex items-center gap-3">
          <h1 className="text-sm font-semibold text-navy-900 whitespace-nowrap">CV Builder</h1>
          <span role="status" className="hidden text-xs text-muted-foreground md:inline whitespace-nowrap">{saveNote || (drafts.storageError || "Saved on this device")}{saveNote?.includes("Sign in") && <> <Link to="/auth" className="underline">Sign in</Link></>}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap">
          <select aria-label="CV template" value={cv.template} onChange={(event) => update("template", event.target.value as TemplateId)} className={inputCls + " w-auto min-w-28 py-1.5"}>
            {templates.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
          <div role="group" aria-label="CV language" className="flex items-center gap-1">
            <Button size="sm" variant={cv.cvLanguage === "en" ? "secondary" : "ghost"} aria-pressed={cv.cvLanguage === "en"} onClick={() => update("cvLanguage", "en")}>English</Button>
            <Button size="sm" variant={cv.cvLanguage === "ar" ? "secondary" : "ghost"} aria-pressed={cv.cvLanguage === "ar"} onClick={() => update("cvLanguage", "ar")}>العربية</Button>
          </div>
          <Button size="sm" variant="outline" onClick={() => {
            if (!auth.user) { setSaveNote("Sign in to save this CV to your dashboard."); return; }
            void upsertSavedCv(savedCvRecord(auth.user.email, cv, cv.fullName || "Untitled CV", libraryId.current)).then(() => setSaveNote("Saved to your dashboard."));
          }}>Save to Dashboard</Button>
          <label className="hidden items-center gap-1.5 text-xs whitespace-nowrap xl:flex"><input type="checkbox" checked={autoSave} onChange={(event) => setAutoSave(event.target.checked)} />Auto-save</label>
          {!auth.user?.unlocked && <span className="hidden rounded-full bg-gold-600/15 px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-gold-700 2xl:inline">49 AED Lifetime</span>}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" disabled={Boolean(exporting)}>
                {exporting ? <LoaderCircle className="size-4 animate-spin" /> : <Download className="size-4" />}
                {exporting ? "Preparing…" : "Download"}
                <ChevronDown className="size-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onSelect={() => download("pdf")}><FileDown /> Download PDF</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => download("docx")}><FileText /> Download Word (.docx)</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </SiteHeader>

      <div className="mx-auto grid max-w-[1400px] grid-cols-1 items-start gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="min-w-0 space-y-6 no-print">
          <TranslationCard cv={cv} apply={(patch) => drafts.updateCv(patchCv(cv, patch))} />
          <CvImport cv={cv} apply={(patch) => drafts.updateCv(patchCv(cv, patch))} />
          <SectionCard number="01" title="UAE Specific Information">
            <PhotoUpload value={cv.photoUrl} onChange={(url) => update("photoUrl", url)} name={cv.fullName} />
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <Field label="Full Name"><input aria-label="Full Name" value={cv.fullName} onChange={(e) => update("fullName", e.target.value)} className={inputCls} /></Field>
              <Field label="Headline / Role"><input aria-label="Headline / Role" value={cv.headline} onChange={(e) => update("headline", e.target.value)} className={inputCls} placeholder="English Teacher" /></Field>
              <Field label="Sector"><SectorPicker value={cv.sector} jobTitle={cv.headline} onManual={() => { sectorManual.current = true; }} onChange={(value) => update("sector", value)} /></Field>
              <Field label="Nationality"><input aria-label="Nationality" value={cv.nationality} onChange={(e) => update("nationality", e.target.value)} className={inputCls} /></Field>
              <Field label="Visa Status / Residence Status"><OptionSelect label="Visa status" value={cv.visaStatus} options={visaOptions.map((item) => item.en)} onChange={(value) => update("visaStatus", value)} /></Field>
              <Field label="Emirates ID (optional)"><input value={cv.emiratesId} onChange={(e) => update("emiratesId", e.target.value)} placeholder="784-XXXX-XXXXXXX-X" className={inputCls} /></Field>
              <Field label="Driving Licence"><OptionSelect label="Driving licence" value={cv.drivingLicense} options={drivingOptions.map((item) => item.en)} onChange={(value) => update("drivingLicense", value)} /></Field>
              <Field label="Date of Birth (optional)"><input type="date" value={cv.dateOfBirth} onChange={(e) => update("dateOfBirth", e.target.value)} className={inputCls} /></Field>
              <Field label="Availability"><input value={cv.availability} onChange={(e) => update("availability", e.target.value)} className={inputCls} /></Field>
              <Field label="LinkedIn URL (optional)"><input type="url" value={cv.linkedin} onChange={(e) => update("linkedin", e.target.value)} className={inputCls} /></Field>
              <Field label="Notice Period"><OptionSelect label="Notice period" value={cv.noticePeriod} options={noticeOptions.map((item) => item.en)} onChange={(value) => update("noticePeriod", value)} /></Field>
              <Field label="Email"><input value={cv.email} onChange={(e) => update("email", e.target.value)} className={inputCls} /></Field>
              <Field label="Phone"><input value={cv.phone} onChange={(e) => update("phone", e.target.value)} className={inputCls} /></Field>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={cv.showDateOfBirth} onChange={(e) => update("showDateOfBirth", e.target.checked)} />Include date of birth on CV</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={cv.showEmiratesId} onChange={(e) => update("showEmiratesId", e.target.checked)} />Include masked Emirates ID on CV</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={cv.showPhoto} onChange={(e) => update("showPhoto", e.target.checked)} />Include photo on CV</label>
              <Field label="Location"><input value={cv.location} onChange={(e) => update("location", e.target.value)} className={inputCls} /></Field>
            </div>
          </SectionCard>
          <AiDraftCard key={cv.cvLanguage} cv={cv} apply={(patch) => drafts.updateCv(patchCv(cv, patch))} />
          <SectionCard number="02" title="Professional Summary">
            <SummaryTool cv={cv} apply={(summary) => update("summary", summary)} />
            <textarea rows={4} value={cv.summary} onChange={(e) => update("summary", e.target.value)} className={inputCls + " resize-none"} />
          </SectionCard>
          <SectionCard number="03" title="Experience" action={<Button variant="ghost" className="text-xs font-semibold text-gold-700" onClick={() => update("experience", [...cv.experience, { id: crypto.randomUUID(), title: "", company: "", period: "", bullets: "" }])}>+ Add Role</Button>}>
            <div className="space-y-4">
              {cv.experience.map((exp) => (
                <div key={exp.id} className="space-y-2 rounded-xl border border-navy-900/10 bg-sand-50/60 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <input value={exp.title} placeholder="Job title" className="w-full border-0 bg-transparent p-0 font-semibold outline-none" onChange={(e) => update("experience", cv.experience.map((row) => row.id === exp.id ? { ...row, title: e.target.value } : row))} />
                    <Button variant="ghost" className="text-xs text-navy-900/40" onClick={() => update("experience", cv.experience.filter((row) => row.id !== exp.id))}>Remove</Button>
                  </div>
                  <input value={exp.company} placeholder="Company, City" className="w-full border-0 bg-transparent p-0 text-sm outline-none" onChange={(e) => update("experience", cv.experience.map((row) => row.id === exp.id ? { ...row, company: e.target.value } : row))} />
                  <input value={exp.period} placeholder="2019 — Present" className="w-full border-0 bg-transparent p-0 text-xs font-medium text-gold-700 outline-none" onChange={(e) => update("experience", cv.experience.map((row) => row.id === exp.id ? { ...row, period: e.target.value } : row))} />
                  <textarea rows={3} value={exp.bullets} placeholder="One achievement per line" className="w-full resize-none border-0 bg-transparent p-0 text-sm outline-none" onChange={(e) => update("experience", cv.experience.map((row) => row.id === exp.id ? { ...row, bullets: e.target.value } : row))} />
                  <BulletsTool language={cv.cvLanguage} role={exp} apply={(bullets) => update("experience", cv.experience.map((row) => row.id === exp.id ? { ...row, bullets } : row))} />
                </div>
              ))}
            </div>
          </SectionCard>
          <SectionCard number="04" title="Education" action={<Button variant="ghost" className="text-xs font-semibold text-gold-700" onClick={() => update("education", [...cv.education, { id: crypto.randomUUID(), degree: "", school: "", year: "" }])}>+ Add</Button>}>
            {cv.education.map((ed) => (
              <div key={ed.id} className="mb-2 grid grid-cols-2 items-center gap-2 sm:grid-cols-[1fr_1fr_80px_auto]">
                <input value={ed.degree} placeholder="Degree" className={inputCls} onChange={(e) => update("education", cv.education.map((row) => row.id === ed.id ? { ...row, degree: e.target.value } : row))} />
                <input value={ed.school} placeholder="School" className={inputCls} onChange={(e) => update("education", cv.education.map((row) => row.id === ed.id ? { ...row, school: e.target.value } : row))} />
                <input value={ed.year} placeholder="Year" className={inputCls} onChange={(e) => update("education", cv.education.map((row) => row.id === ed.id ? { ...row, year: e.target.value } : row))} />
                <Button variant="ghost" onClick={() => update("education", cv.education.filter((row) => row.id !== ed.id))}>×</Button>
              </div>
            ))}
          </SectionCard>
          <SectionCard number="05" title="Languages" action={<Button variant="ghost" className="text-xs font-semibold text-gold-700" onClick={() => update("languages", [...cv.languages, { id: crypto.randomUUID(), name: "", level: "Fluent" }])}>+ Add</Button>}>
            {cv.languages.map((row) => (
              <div key={row.id} className="mb-2 grid grid-cols-[1fr_1fr_auto] items-center gap-2">
                <input value={row.name} placeholder="Language" className={inputCls} onChange={(e) => update("languages", cv.languages.map((item) => item.id === row.id ? { ...item, name: e.target.value } : item))} />
                <select value={row.level} className={inputCls} onChange={(e) => update("languages", cv.languages.map((item) => item.id === row.id ? { ...item, level: e.target.value } : item))}>
                  {["Native", "Fluent", "Professional", "Conversational", "Basic"].map((level) => <option key={level}>{level}</option>)}
                </select>
                <Button variant="ghost" onClick={() => update("languages", cv.languages.filter((item) => item.id !== row.id))}>×</Button>
              </div>
            ))}
          </SectionCard>
          <SectionCard number="06" title="Skills">
            <SkillsTool cv={cv} apply={(skills) => update("skills", skills)} />
            <textarea rows={3} value={cv.skills} onChange={(e) => update("skills", e.target.value)} className={inputCls + " resize-none"} />
          </SectionCard>
          <AtsTool cv={cv} apply={(patch) => drafts.updateCv(patchCv(cv, patch))} />
        </div>
        <div className="min-w-0 lg:sticky lg:top-40">
          <div className="document-preview mx-auto min-h-[600px] w-full max-w-[720px] bg-card shadow-2xl ring-1 ring-border" dir={cv.cvLanguage === "ar" ? "rtl" : "ltr"} lang={cv.cvLanguage}>
            <LivePreview cv={cv} />
          </div>
          <p className="mt-4 text-center text-[11px] font-semibold text-navy-900/50 uppercase">{templates.find((item) => item.id === cv.template)?.label}</p>
        </div>
      </div>
      {cv.fullName.trim() && <div className="mx-auto max-w-[1400px] px-4 pb-16 sm:px-6"><MemberTools cv={cv} /></div>}
      <MembershipModal
        open={payOpen}
        user={auth.user}
        busy={payBusy}
        error={payError}
        onClose={() => setPayOpen(false)}
        onSubmit={(input) => void confirmAccess(input)}
      />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block space-y-1.5"><span className="text-[10px] font-bold tracking-wider text-navy-900/60 uppercase">{label}</span>{children}</label>;
}
function SectionCard({ number, title, children, action }: { number: string; title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="border-b border-border px-2 py-6 sm:px-6">
      <div className="mb-5 flex items-center justify-between">
        <h3 className="flex items-center gap-3 font-display text-lg font-medium"><span className="flex size-7 items-center justify-center rounded-full bg-sand-100 text-[11px] font-semibold text-gold-700 ring-1 ring-gold-600/20">{number}</span>{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}
function OptionSelect({ value, options, onChange, label }: { value: string; options: string[]; onChange: (value: string) => void; label: string }) {
  const resolved = resolveOption(value);
  const shown = options.includes(value) ? value : resolved && options.includes(resolved.en) ? resolved.en : value;
  const known = options.includes(shown);
  return (
    <div className="space-y-2">
      <select aria-label={label} className={inputCls} value={known ? shown : "custom"} onChange={(event) => onChange(event.target.value === "custom" ? "" : event.target.value)}>
        {options.map((option) => <option key={option}>{option}</option>)}
        <option value="custom">Other / enter details</option>
      </select>
      {!known && <input aria-label={`${label} — other details`} className={inputCls} value={value} onChange={(event) => onChange(event.target.value)} />}
    </div>
  );
}
function PhotoUpload({ value, onChange, name }: { value: string; onChange: (url: string) => void; name: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-navy-900/10 bg-sand-50 p-4">
      {value ? <img src={value} alt={name || "Profile"} className="size-16 rounded-lg object-cover" /> : <div className="grid size-16 place-items-center rounded-lg bg-sand-200 text-[10px] text-navy-900/40 uppercase">Photo</div>}
      <div className="min-w-0 flex-1"><div className="text-xs font-semibold">Profile Photo</div><div className="mt-0.5 text-[11px] text-navy-900/50">UAE-standard headshot. JPG, PNG, or WebP.</div></div>
      <Button variant="outline" className="rounded-lg text-xs" onClick={() => inputRef.current?.click()}>{value ? "Replace" : "Upload"}</Button>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => onChange(String(reader.result)); reader.readAsDataURL(file); event.target.value = ""; }} />
    </div>
  );
}

function LivePreview({ cv }: { cv: CV }) {
  if (cv.template === "modern") return <TemplateModern cv={cv} />;
  if (cv.template === "classic") return <TemplateClassic cv={cv} />;
  return <TemplateCreative cv={cv} />;
}
function TemplateCreative({ cv }: { cv: CV }) {
  const l = labels[cv.cvLanguage];
  return (
    <div className="flex h-full flex-col border-s-8 border-gold-600 font-sans text-navy-900">
      <div className="grid grid-cols-12">
        <div className="col-span-8 bg-navy-950 p-6 text-white sm:p-8">
          <h2 className="font-display text-3xl leading-none font-medium">{cv.fullName || "Your Name"}</h2>
          <p className="mt-3 text-sm text-gold-500">{cv.headline}</p>
        </div>
        <div className="col-span-4 flex flex-col justify-between bg-sand-100 p-4 text-[10px]">
          {cv.showPhoto && cv.photoUrl ? <img src={cv.photoUrl} alt="" className="mb-3 h-20 w-full object-cover" /> : <div className="mb-3 h-16 bg-gold-600/30" />}
          <div><div>{cv.location}</div><bdi dir="ltr">{cv.phone}</bdi><div><bdi dir="ltr">{cv.email}</bdi></div></div>
        </div>
      </div>
      <div className="space-y-5 p-6">
        <Block title={l.summary}><p className="text-[11px] leading-relaxed">{cv.summary}</p></Block>
        <Block title={l.experience}>{cv.experience.map((item) => <Role key={item.id} item={item} />)}</Block>
        <div className="grid gap-4 sm:grid-cols-2">
          <Block title={l.personal}><Rows cv={cv} /></Block>
          <Block title={l.skills}><p className="text-[10px]">{cv.skills}</p></Block>
        </div>
      </div>
    </div>
  );
}
function TemplateModern({ cv }: { cv: CV }) {
  const l = labels[cv.cvLanguage];
  return (
    <div className="flex h-full border-t-4 border-gold-600 font-sans">
      <aside className="w-[34%] space-y-5 bg-navy-900 p-4 text-white sm:p-6">
        {cv.showPhoto && cv.photoUrl ? <img src={cv.photoUrl} alt="" className="size-16 rounded-full object-cover ring-2 ring-gold-600" /> : null}
        <div><h2 className="font-display text-xl leading-tight">{cv.fullName}</h2><p className="mt-1 text-xs text-gold-500">{cv.headline}</p></div>
        <div className="space-y-1 text-[10px] text-white/80"><div>{cv.location}</div><bdi dir="ltr">{cv.email}</bdi><div><bdi dir="ltr">{cv.phone}</bdi></div></div>
        <Block title={l.personal} light><Rows cv={cv} dark /></Block>
        <Block title={l.skills} light><p className="text-[10px] text-white/80">{cv.skills}</p></Block>
        <Block title={l.languages} light>{cv.languages.map((item) => <div key={item.id} className="flex justify-between text-[10px] text-white/80"><span>{documentValue(item.name, cv.cvLanguage)}</span><span>{documentValue(item.level, cv.cvLanguage)}</span></div>)}</Block>
      </aside>
      <div className="min-w-0 flex-1 space-y-5 p-4 text-navy-900 sm:p-6">
        <Block title={l.summary}><p className="text-[11px] leading-relaxed">{cv.summary}</p></Block>
        <Block title={l.experience}>{cv.experience.map((item) => <Role key={item.id} item={item} />)}</Block>
        <Block title={l.education}>{cv.education.map((item) => <div key={item.id} className="text-[10px]"><span className="font-semibold">{item.degree}</span> — {item.school}, {item.year}</div>)}</Block>
      </div>
    </div>
  );
}
function TemplateClassic({ cv }: { cv: CV }) {
  const l = labels[cv.cvLanguage];
  return (
    <div className="h-full space-y-5 p-6 font-sans text-navy-900 sm:p-10">
      <header className="text-center">
        <div className="flex items-center justify-center gap-4">
          <div>
            <h2 className="font-display text-3xl font-medium tracking-wide">{cv.fullName}</h2>
            <p className="mt-1 text-sm text-navy-900/70">{cv.headline}</p>
            <p className="mt-2 text-[10px] text-navy-900/60">{cv.location} · <bdi dir="ltr">{cv.email}</bdi> · <bdi dir="ltr">{cv.phone}</bdi></p>
          </div>
          {cv.showPhoto && cv.photoUrl ? <img src={cv.photoUrl} alt="" className="size-16 object-cover" /> : null}
        </div>
        <div className="mx-auto mt-4 h-px w-40 bg-gold-600" />
      </header>
      <Block title={l.personal}><div className="rounded bg-sand-100/70 px-4 py-2"><Rows cv={cv} /></div></Block>
      <Block title={l.summary}><p className="text-[11px] leading-relaxed">{cv.summary}</p></Block>
      <Block title={l.experience}>{cv.experience.map((item) => <Role key={item.id} item={item} />)}</Block>
      <Block title={l.education}>{cv.education.map((item) => <div key={item.id} className="text-[10px]"><div className="font-semibold">{item.degree}</div><div>{item.school}, {item.year}</div></div>)}</Block>
      <Block title={l.languages}>{cv.languages.map((item) => <span key={item.id} className="me-3 text-[10px]">{documentValue(item.name, cv.cvLanguage)} · {documentValue(item.level, cv.cvLanguage)}</span>)}</Block>
    </div>
  );
}
function Block({ title, children, light = false }: { title: string; children: React.ReactNode; light?: boolean }) {
  return <div><h4 className={`mb-2 border-b pb-1 text-[10px] font-bold tracking-widest uppercase ${light ? "border-white/20 text-gold-500" : "border-gold-600 text-navy-900"}`}>{title}</h4>{children}</div>;
}
function Role({ item }: { item: CV["experience"][number] }) {
  return (
    <div className="mb-3">
      <div className="flex items-baseline justify-between gap-3"><span className="text-[11px] font-bold">{item.title}</span><span className="text-[9px] font-bold whitespace-nowrap text-gold-700">{item.period}</span></div>
      <p className="text-[10px] font-semibold">{item.company}</p>
      <ul className="list-disc space-y-0.5 ps-3.5 text-[10px] text-navy-900/70">{lines(item.bullets).map((line) => <li key={line}>{line}</li>)}</ul>
    </div>
  );
}
function Rows({ cv, dark = false }: { cv: CV; dark?: boolean }) {
  return <>{personalDetails(cv).map(([key, value]) => dark ? <div key={key} className="text-[10px] text-white/80">{key}: <bdi>{value}</bdi></div> : <div key={key} className="flex justify-between gap-2 py-0.5 text-[10px]"><span className="text-navy-900/60">{key}</span><span className="font-semibold">{value}</span></div>)}</>;
}
