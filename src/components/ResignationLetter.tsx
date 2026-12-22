import { useMemo, useState } from "react";
import { toast } from "sonner";
import { PhotoBanner, SiteFooter, SiteHeader } from "./SiteHeader";
import { Button } from "./ui/button";
import { postAi } from "../lib/ai-client";
import { publicError } from "../lib/public-error";
import { loadDraftState } from "../lib/drafts";
import { deliverFile } from "../lib/export/download";

const notices = [
  { id: "30", label: "30 days", days: 30 },
  { id: "60", label: "60 days", days: 60 },
  { id: "90", label: "90 days", days: 90 },
  { id: "14", label: "14 days — Probation", days: 14 },
  { id: "0", label: "Immediate / End of Contract", days: 0 },
] as const;

const tones = ["Standard Professional", "Grateful & Warm", "Short & Formal", "Probation Notice", "End-of-Contract Non-Renewal"] as const;
const emirates = ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Ras Al Khaimah", "Fujairah", "Umm Al Quwain"];
const inputCls = "w-full px-3 py-2 bg-sand-50 border border-navy-900/10 rounded-lg text-sm outline-none focus:ring-2 focus:ring-gold-600";

function addDays(value: string, days: number) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function pretty(value: string) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-AE", { day: "numeric", month: "long", year: "numeric" });
}

export function ResignationLetter() {
  const cv = useMemo(() => {
    const state = loadDraftState();
    return state.drafts.find((draft) => draft.id === state.activeId)?.cv ?? null;
  }, []);
  const [fullName, setFullName] = useState(cv?.fullName ?? "");
  const [jobTitle, setJobTitle] = useState(cv?.headline ?? "");
  const [company, setCompany] = useState("");
  const [manager, setManager] = useState("");
  const [emirate, setEmirate] = useState("Dubai");
  const [notice, setNotice] = useState<(typeof notices)[number]["id"]>("30");
  const [resignationDate, setResignationDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [tone, setTone] = useState<(typeof tones)[number]>("Standard Professional");
  const [certificate, setCertificate] = useState(true);
  const [settlement, setSettlement] = useState(true);
  const [visa, setVisa] = useState(true);
  const [letter, setLetter] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const noticeItem = notices.find((item) => item.id === notice) ?? notices[0]!;
  const lastDay = addDays(resignationDate, noticeItem.days);
  const opening = tone === "Grateful & Warm"
    ? `I am writing with gratitude to resign from my role as ${jobTitle || "my current position"}.`
    : tone === "Short & Formal"
      ? `Please accept this letter as notice of my resignation.`
      : tone === "Probation Notice"
        ? `I am writing to give notice during my probation period.`
        : tone === "End-of-Contract Non-Renewal"
          ? `I am writing to confirm that I will not renew my contract when it ends.`
          : `Please accept this letter as formal notice of my resignation from the position of ${jobTitle || "my current role"}.`;
  const requests = [
    certificate ? "I would be grateful for an experience certificate confirming my employment, job title, and dates of service." : "",
    settlement ? "Please also share the timeline for my final settlement, including the end-of-service gratuity statement." : "",
    visa ? "Kindly confirm the visa cancellation timeline and the grace period that will apply after my last working day." : "",
  ].filter(Boolean);
  const composed = [
    fullName || "Your name",
    emirate,
    pretty(resignationDate),
    "",
    manager || "Human Resources",
    company || "Company name",
    emirate,
    "",
    `Dear ${manager || "Human Resources"},`,
    "",
    opening,
    "",
    `My notice period is ${noticeItem.label}. My resignation date is ${pretty(resignationDate)}, and my last working day will be ${pretty(lastDay) || pretty(resignationDate)}.`,
    "",
    `I will complete an orderly handover of my responsibilities before that date.`,
    requests.length ? `\n${requests.join(" ")}` : "",
    "",
    "Yours sincerely,",
    fullName || "Your name",
  ].join("\n");
  const shown = letter.trim() || composed;

  async function polish() {
    setLoading(true);
    setError(null);
    try {
      const result = await postAi<{ letter: string }>("/api/cv/resignation", {
        tone,
        fullName,
        jobTitle,
        company,
        manager,
        emirate,
        notice: noticeItem.label,
        resignationDate: pretty(resignationDate),
        lastDay: pretty(lastDay),
        requestCertificate: certificate,
        requestSettlement: settlement,
        requestVisa: visa,
        draft: composed,
      });
      setLetter(result.letter);
    } catch (caught) {
      setError(publicError(caught));
    } finally {
      setLoading(false);
    }
  }

  async function download(kind: "pdf" | "docx") {
    const blob = kind === "pdf"
      ? await import("../lib/export/letter-pdf").then(({ generateLetterPdf }) => generateLetterPdf(shown, "en", fullName || "Resignation"))
      : await import("../lib/export/letter-docx").then(({ generateLetterDocx }) => generateLetterDocx(shown, "en", fullName || "Resignation"));
    await deliverFile(blob, `${fullName || "Resignation"}-resignation.${kind === "pdf" ? "pdf" : "docx"}`);
    toast.success("Your file is downloading.");
  }

  return (
    <div className="min-h-screen bg-sand-50 text-navy-900">
      <SiteHeader>
        <span className="text-xs text-muted-foreground">Resignation letter · free</span>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => void navigator.clipboard.writeText(shown)}>Copy text</Button>
          <Button size="sm" onClick={() => void download("pdf")}>Download PDF</Button>
          <Button size="sm" variant="outline" onClick={() => void download("docx")}>Download Word</Button>
        </div>
      </SiteHeader>
      <PhotoBanner image="/images/dubai-marina-twilight.jpg" title="A clear UAE resignation." lede="The letter on the right updates as you type. Notice, last working day, certificate, settlement, and visa cancellation stay in your own words." />
      <div className="mx-auto grid max-w-[1400px] items-start gap-8 px-6 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
          <label className="block text-sm"><span className="text-[10px] font-bold tracking-wider uppercase">Full name</span><input className={`${inputCls} mt-1`} value={fullName} onChange={(event) => { setLetter(""); setFullName(event.target.value); }} /></label>
          <label className="block text-sm"><span className="text-[10px] font-bold tracking-wider uppercase">Job title</span><input className={`${inputCls} mt-1`} value={jobTitle} onChange={(event) => { setLetter(""); setJobTitle(event.target.value); }} /></label>
          <label className="block text-sm"><span className="text-[10px] font-bold tracking-wider uppercase">Company</span><input className={`${inputCls} mt-1`} value={company} onChange={(event) => { setLetter(""); setCompany(event.target.value); }} /></label>
          <label className="block text-sm"><span className="text-[10px] font-bold tracking-wider uppercase">Manager / HR</span><input className={`${inputCls} mt-1`} value={manager} onChange={(event) => { setLetter(""); setManager(event.target.value); }} /></label>
          <label className="block text-sm"><span className="text-[10px] font-bold tracking-wider uppercase">Emirate</span>
            <select className={`${inputCls} mt-1`} value={emirate} onChange={(event) => { setLetter(""); setEmirate(event.target.value); }}>{emirates.map((item) => <option key={item}>{item}</option>)}</select>
          </label>
          <label className="block text-sm"><span className="text-[10px] font-bold tracking-wider uppercase">Notice period</span>
            <select className={`${inputCls} mt-1`} value={notice} onChange={(event) => { setLetter(""); setNotice(event.target.value as (typeof notices)[number]["id"]); }}>{notices.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm"><span className="text-[10px] font-bold tracking-wider uppercase">Resignation date</span><input type="date" className={`${inputCls} mt-1`} value={resignationDate} onChange={(event) => { setLetter(""); setResignationDate(event.target.value); }} /></label>
            <label className="block text-sm"><span className="text-[10px] font-bold tracking-wider uppercase">Last working day</span><input className={`${inputCls} mt-1`} readOnly value={pretty(lastDay)} /></label>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {tones.map((item) => (
              <button key={item} type="button" onClick={() => { setLetter(""); setTone(item); }} className={`rounded-lg border p-3 text-start text-sm ${tone === item ? "border-gold-600 bg-gold-600/5" : "border-navy-900/10"}`}>{item}</button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={certificate} onChange={(event) => { setLetter(""); setCertificate(event.target.checked); }} />Request experience / employment certificate</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settlement} onChange={(event) => { setLetter(""); setSettlement(event.target.checked); }} />Request final settlement and gratuity statement</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={visa} onChange={(event) => { setLetter(""); setVisa(event.target.checked); }} />Request visa cancellation timeline</label>
          <Button className="h-auto w-full rounded-xl bg-navy-900 py-3 text-sm font-semibold text-sand-50" disabled={loading} onClick={() => void polish()}>{loading ? "Polishing…" : "Polish this letter"}</Button>
          {error && <p className="text-sm text-red-800">{error}</p>}
        </div>
        <article className="document-preview min-h-[640px] bg-white p-8 font-serif text-[13px] leading-relaxed whitespace-pre-wrap shadow-2xl ring-1 ring-border sm:p-14">{shown}</article>
      </div>
      <SiteFooter />
    </div>
  );
}
