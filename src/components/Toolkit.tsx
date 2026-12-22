import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarSearch, Check, Copy, ExternalLink, Lock, Mic, Sparkles, Timer, Trophy } from "lucide-react";
import { SiteFooter, SiteHeader } from "./SiteHeader";
import { useAuth } from "../lib/session";
import { toolGate, useSiteSettings } from "../lib/site-settings";

const prep = [
  "Map the job's top five requirements to examples from your own experience. Be honest about gaps.",
  "Prepare four STAR stories: situation, task, action, result. Use real numbers, not invented metrics.",
  "Practise a 60-second introduction linking your experience to this role.",
  "Research the employer's products, customers and recent official announcements. Ask about priorities, success measures and team structure.",
  "Be ready to explain your visa status, notice period and relocation plans without sending identity documents prematurely.",
  "Check your interview time zone, route or video setup. Write down the next-step timeline before leaving.",
];

const rhythm = [
  { lead: "Within 24 hours of an interview:", text: "send a short, specific thank-you." },
  { lead: "After the agreed timeline:", text: "send one polite progress check. If no timeline was given, wait roughly 5–7 business days." },
  { lead: "After applying:", text: "follow the posting's instructions; one relevant follow-up after 7–10 business days is usually enough." },
  { lead: "No reply:", text: "do not repeatedly message the same person. Keep applying elsewhere and respect “no contact” requests." },
];

const emails = [
  {
    title: "After applying",
    subject: "Application follow-up — [Role]",
    body: "Dear [Name],\nI applied for [Role] on [Date] and remain interested in the opportunity at [Company]. My experience in [Relevant area] aligns with [Specific requirement]. Please let me know if any additional information would be helpful.\n\nKind regards,\n[Your name]",
  },
  {
    title: "After an interview",
    subject: "Thank you — [Role] interview",
    body: "Dear [Name],\nThank you for discussing [Role] with me today. I particularly enjoyed learning about [Specific challenge]. My experience in [Relevant example] would help me contribute to that work. I look forward to the next steps you mentioned.\n\nKind regards,\n[Your name]",
  },
  {
    title: "Request a networking conversation",
    subject: "Learning about [Industry] in [City]",
    body: "Hello [Name],\nI came across your work on [Specific project or shared interest]. I am exploring [Role/Industry] opportunities in [City] and would value your perspective. Would you be open to a brief 15-minute conversation? No worries if your schedule does not allow it.\n\nThank you,\n[Your name]",
  },
];

const network = [
  { title: "Be specific", text: "Choose two professional groups relevant to your role: alumni, industry associations or local meetups. Introduce yourself through a shared topic rather than asking strangers for a job." },
  { title: "Give before asking", text: "Comment thoughtfully on professional work, share useful resources and ask informed questions. Request a short conversation, not an immediate referral." },
  { title: "Turn contact into connection", text: "After an event, mention the discussion you shared. Keep a small weekly goal: a few thoughtful conversations and a relevant event, not hundreds of generic messages." },
];

const cities = ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Ras Al Khaimah", "Al Ain", "Riyadh", "Jeddah", "Doha", "Manama", "Muscat", "Kuwait City"];

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

function EmailCard({ title, subject, body }: { title: string; subject: string; body: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <article className="flex flex-col rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
      <p className="text-[11px] font-semibold tracking-widest text-gold-700 uppercase">{title}</p>
      <p className="mt-3 text-sm font-semibold">Subject: {subject}</p>
      <div className="mt-3 flex-1 rounded-xl bg-sand-50 p-4 text-sm leading-relaxed whitespace-pre-line text-navy-900/80 ring-1 ring-black/5">{body}</div>
      <button
        type="button"
        aria-live="polite"
        className={"mt-4 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors " + (copied ? "bg-emerald-700 text-white" : "bg-navy-900 text-sand-50 hover:bg-navy-950")}
        onClick={() => void copyText("Subject: " + subject + "\n\n" + body).then((ok) => { if (ok) { setCopied(true); window.setTimeout(() => setCopied(false), 2200); } })}
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? "Copied" : "Copy email"}
      </button>
    </article>
  );
}

type EventRow = { title: string; url: string; host: string; snippet: string };

function NetworkingEvents() {
  const auth = useAuth();
  const [city, setCity] = useState("Dubai");
  const [industry, setIndustry] = useState("");
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState<EventRow[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function search(event: React.FormEvent) {
    event.preventDefault();
    if (!city.trim()) return;
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch("/api/networking-events", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ city: city.trim(), industry: industry.trim() }),
      });
      const payload = (await response.json().catch(() => ({}))) as { events?: EventRow[]; notice?: string; error?: string };
      if (!response.ok) throw new Error(payload.error || "Search is unavailable right now.");
      setRows(payload.events ?? []);
      setNotice(payload.notice || null);
    } catch (caught) {
      setRows([]);
      setNotice(caught instanceof Error ? caught.message : "Search is unavailable right now.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="events" className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:p-10">
      <div className="flex items-center gap-3"><CalendarSearch className="size-6 text-gold-700" /><h2 className="font-display m-0 text-3xl sm:text-4xl">Networking events</h2></div>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-navy-900/70">Discover public event pages. Check dates, organizer, location and any admission fee on the source before attending; results may include past events.</p>
      <form onSubmit={(event) => void search(event)} className="mt-6 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <label className="grid gap-1 text-xs font-semibold tracking-wide text-navy-900/60 uppercase">City
          <input list="toolkit-cities" className="rounded-lg border border-navy-900/10 bg-sand-50 px-3 py-2.5 text-sm font-normal tracking-normal text-navy-900 normal-case outline-none focus:ring-2 focus:ring-gold-600" value={city} onChange={(event) => setCity(event.target.value)} placeholder="Dubai" />
          <datalist id="toolkit-cities">{cities.map((item) => <option key={item} value={item} />)}</datalist>
        </label>
        <label className="grid gap-1 text-xs font-semibold tracking-wide text-navy-900/60 uppercase">Industry
          <input className="rounded-lg border border-navy-900/10 bg-sand-50 px-3 py-2.5 text-sm font-normal tracking-normal text-navy-900 normal-case outline-none focus:ring-2 focus:ring-gold-600" value={industry} onChange={(event) => setIndustry(event.target.value)} placeholder="e.g. Fintech, Hospitality, Engineering" />
        </label>
        <div className="flex items-end">
          {auth.user ? (
            <button type="submit" disabled={busy} className="w-full rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-sand-50 disabled:opacity-60">{busy ? "Searching…" : "Search events"}</button>
          ) : (
            <Link to="/auth?next=/toolkit" className="w-full rounded-xl bg-gold-600 px-5 py-2.5 text-center text-sm font-semibold text-navy-950 no-underline">Free sign-in for event search</Link>
          )}
        </div>
      </form>
      {notice && <p className="mt-5 rounded-xl bg-sand-50 p-4 text-sm text-navy-900/70 ring-1 ring-black/5">{notice}</p>}
      {rows && rows.length > 0 && (
        <ul className="mt-6 grid gap-3 md:grid-cols-2">
          {rows.map((row) => (
            <li key={row.url} className="rounded-2xl bg-sand-50 p-5 ring-1 ring-black/5">
              <a href={row.url} target="_blank" rel="noopener noreferrer" className="flex items-start justify-between gap-3 font-semibold text-navy-900 no-underline hover:text-gold-700">{row.title}<ExternalLink className="mt-1 size-4 shrink-0" /></a>
              <p className="mt-1 text-xs text-gold-700">{row.host}</p>
              {row.snippet && <p className="mt-2 mb-0 text-sm leading-relaxed text-navy-900/70">{row.snippet}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function Toolkit() {
  const auth = useAuth();
  const siteSettings = useSiteSettings();
  return (
    <div className="min-h-screen bg-sand-50 text-navy-900">
      <SiteHeader />
      <header className="relative isolate overflow-hidden bg-navy-950 text-sand-50">
        <img src="/images/dubai-difc-parallax.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-navy-950/75 to-navy-950" />
        <div className="relative mx-auto max-w-6xl px-6 py-16 sm:py-20">
          <span className="inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-gold-600/15 px-4 py-1.5 text-[11px] font-semibold tracking-widest text-gold-500 uppercase"><Sparkles className="size-3.5" /> Always free · No purchase needed</span>
          <h1 className="font-display mt-5 text-4xl font-medium sm:text-6xl">Your Gulf job-hunting toolkit</h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-sand-50/80 sm:text-lg">Prepare with purpose, follow up with confidence and meet people in your industry. Hiring decisions remain with employers; no tool can guarantee a job.</p>
          <div className="mt-8 flex flex-wrap gap-3 text-sm">
            <a href="#prep" className="rounded-full bg-white/10 px-4 py-2 text-sand-50 no-underline hover:bg-white/20">Interview preparation</a>
            <a href="#follow-up" className="rounded-full bg-white/10 px-4 py-2 text-sand-50 no-underline hover:bg-white/20">Follow-up rhythm</a>
            <a href="#emails" className="rounded-full bg-white/10 px-4 py-2 text-sand-50 no-underline hover:bg-white/20">Email templates</a>
            <a href="#events" className="rounded-full bg-white/10 px-4 py-2 text-sand-50 no-underline hover:bg-white/20">Networking events</a>
            <Link to="/mock-interview" className="rounded-full bg-gold-600 px-4 py-2 font-semibold text-navy-950 no-underline">Live mock interview</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-10 px-6 py-12 sm:py-16">
        <section className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
          <div id="prep" className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:p-10">
            <p className="text-[11px] font-semibold tracking-widest text-gold-700 uppercase">Step one</p>
            <h2 className="font-display mt-2 text-3xl sm:text-4xl">Interview preparation</h2>
            <ol className="mt-6 grid gap-3 p-0">
              {prep.map((item, index) => (
                <li key={item} className="flex list-none gap-4 rounded-2xl bg-sand-50 p-4 text-sm leading-relaxed ring-1 ring-black/5">
                  <span className="font-display grid size-8 shrink-0 place-items-center rounded-full bg-navy-900 text-sm text-gold-500">{index + 1}</span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          </div>
          <div id="follow-up" className="flex flex-col rounded-3xl bg-navy-950 p-6 text-sand-50 shadow-sm sm:p-10">
            <p className="text-[11px] font-semibold tracking-widest text-gold-500 uppercase">Step two</p>
            <h2 className="font-display mt-2 text-3xl sm:text-4xl">A follow-up rhythm</h2>
            <ul className="mt-6 grid gap-4 p-0">
              {rhythm.map((item) => (
                <li key={item.lead} className="list-none border-l-2 border-gold-600 pl-4 text-sm leading-relaxed text-sand-50/85"><span className="font-semibold text-sand-50">{item.lead}</span> {item.text}</li>
              ))}
              <li className="list-none border-l-2 border-gold-600 pl-4 text-sm leading-relaxed text-sand-50/85"><span className="font-semibold text-sand-50">Keep a record:</span> save contacts, interview notes and your next follow-up date in <Link to="/applications" className="font-semibold text-gold-500 underline underline-offset-4">My applications</Link>.</li>
            </ul>
            <Link to="/applications" className="mt-8 inline-flex items-center justify-center gap-2 self-start rounded-xl bg-gold-600 px-5 py-3 text-sm font-semibold text-navy-950 no-underline">My applications <ArrowRight className="size-4" /></Link>
          </div>
        </section>

        <section className="relative overflow-hidden rounded-3xl bg-navy-950 text-sand-50 shadow-xl ring-1 ring-gold-600/30">
          <div className="grid items-center lg:grid-cols-[1.1fr_1fr]">
            <div className="p-6 sm:p-10">
              <span className="inline-flex items-center gap-2 rounded-full bg-gold-600 px-3 py-1 text-[10px] font-bold tracking-widest text-navy-950 uppercase"><Lock className="size-3" /> Paid members only</span>
              <h2 className="font-display mt-4 text-3xl sm:text-5xl">Rehearse with a live interviewer before the real one.</h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-sand-50/75 sm:text-base">David Mercer, Senior Hiring Director, interviews you face to face on a live video call. He asks questions for your industry, listens, responds to what you actually say, and scores you the moment you hang up.</p>
              <ul className="mt-6 grid gap-2 p-0 text-sm sm:grid-cols-3">
                <li className="flex list-none items-center gap-2"><Timer className="size-4 text-gold-500" /> 5-minute live call</li>
                <li className="flex list-none items-center gap-2"><Mic className="size-4 text-gold-500" /> Speak or type</li>
                <li className="flex list-none items-center gap-2"><Trophy className="size-4 text-gold-500" /> Instant scorecard</li>
              </ul>
              <Link to="/mock-interview" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-gold-600 px-6 py-3.5 text-sm font-semibold text-navy-950 no-underline shadow-lg shadow-gold-600/20">{toolGate(siteSettings, "mock_interview", auth.user) === "paid" ? `Unlock with ${siteSettings.priceLabel} once-off · Lifetime access` : "Start your mock interview"} <ArrowRight className="size-4" /></Link>
            </div>
            <div className="relative h-64 lg:h-full lg:min-h-[420px]">
              <img src="/images/mock-interviewer-avatar.jpg" alt="David Mercer, your mock interviewer" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-950/20 to-transparent max-lg:bg-gradient-to-t" />
              <span className="absolute top-4 right-4 flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-bold tracking-widest text-white uppercase"><span className="size-1.5 animate-pulse rounded-full bg-white" /> Live</span>
            </div>
          </div>
        </section>

        <section id="emails">
          <p className="text-[11px] font-semibold tracking-widest text-gold-700 uppercase">Step three</p>
          <h2 className="font-display mt-2 text-3xl sm:text-4xl">Emails you can make your own</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">{emails.map((item) => <EmailCard key={item.title} {...item} />)}</div>
        </section>

        <section>
          <p className="text-[11px] font-semibold tracking-widest text-gold-700 uppercase">Step four</p>
          <h2 className="font-display mt-2 text-3xl sm:text-4xl">Build a useful network</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {network.map((item, index) => (
              <article key={item.title} className="rounded-2xl border-t-4 border-gold-600 bg-white p-6 shadow-sm ring-1 ring-black/5">
                <span className="font-display text-4xl text-gold-600">0{index + 1}</span>
                <h3 className="font-display mt-2 text-2xl">{item.title}</h3>
                <p className="mb-0 text-sm leading-relaxed text-navy-900/70">{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        <NetworkingEvents />
      </main>
      <SiteFooter />
    </div>
  );
}
