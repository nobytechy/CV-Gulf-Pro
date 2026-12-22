import { useEffect, useMemo, useState } from "react";
import { SiteFooter, SiteHeader, PhotoBanner } from "./SiteHeader";
import { postAi } from "../lib/ai-client";
import { publicError } from "../lib/public-error";
import { MarketScan } from "./MarketScan";
import { legalDisclaimer } from "../lib/uae-guide";
import { experienceLevels, packageNotes, quoteBenchmarks, salaryFilters, salaryPlaces, salarySectors, sectorsForFilter, type ExperienceId, type SalaryFilterId, type SalaryQuote } from "../lib/salary-benchmarks";

const input = "w-full rounded-lg border border-navy-900/10 bg-sand-50 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold-600";

type Insight = { inDemandSkills: string[]; salaryGuidance: string; recruiterExpectations: string[]; hiringTrends: string[] };

function money(value: number) {
  return new Intl.NumberFormat("en-AE").format(value);
}

export function Insights() {
  const [bracket, setBracket] = useState<SalaryFilterId>("all");
  const visible = sectorsForFilter(bracket);
  const [sector, setSector] = useState(visible[0]!.id);
  const roles = salarySectors.find((item) => item.id === sector)?.roles ?? [];
  const [role, setRole] = useState(roles[0]?.title ?? "");
  const [emirate, setEmirate] = useState<(typeof salaryPlaces)[number]>("Dubai");
  const [experience, setExperience] = useState<ExperienceId>("mid");
  const [remote, setRemote] = useState<SalaryQuote | null>(null);
  const [insight, setInsight] = useState<Insight | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const local = useMemo(() => quoteBenchmarks({ sector, role, emirate, experience }), [sector, role, emirate, experience]);
  const quote = remote && remote.sectorId === sector && remote.focus.title === role && remote.emirate === emirate && remote.experience === experience ? remote : local;

  useEffect(() => {
    const next = salarySectors.find((item) => item.id === sector)?.roles[0]?.title;
    if (next && !roles.some((item) => item.title === role)) setRole(next);
  }, [sector, role, roles]);

  useEffect(() => {
    const params = new URLSearchParams({ sector, role, emirate, experience });
    const controller = new AbortController();
    fetch(`/api/cv/benchmarks?${params}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("benchmarks"))))
      .then((payload: SalaryQuote) => setRemote(payload))
      .catch(() => setRemote(null));
    return () => controller.abort();
  }, [sector, role, emirate, experience]);

  async function personalize() {
    setPending(true);
    setNote(null);
    try {
      setInsight(await postAi<Insight>("/api/cv/insights", { sector: `${quote.sector} · ${emirate} · ${quote.experienceLabel}`, role, language: "en" }));
    } catch (caught) {
      setInsight(null);
      setNote(publicError(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="min-h-screen bg-sand-50 text-navy-900">
      <SiteHeader />
      <PhotoBanner image="/images/dubai-difc-parallax.jpg" title="UAE salary guide, 2026" lede="Real 2026 monthly UAE salary benchmarks across 25 sectors — from entry-level and fresh graduate roles through senior directors. School leavers can start with the Freshers filter." />
      <section className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-4 flex flex-wrap justify-center gap-2">
          {salaryFilters.map((item) => (
            <button key={item.id} type="button" className={`rounded-full px-3 py-2 text-xs font-semibold ${bracket === item.id ? "bg-navy-900 text-sand-50" : "bg-white ring-1 ring-black/10"}`} onClick={() => { setBracket(item.id); const next = sectorsForFilter(item.id); if (!next.some((sectorItem) => sectorItem.id === sector)) setSector(next[0]!.id); if (item.id === "affordable" || item.id === "freshers") setExperience("fresher"); }}>{item.label}</button>
          ))}
        </div>
        <div className="grid gap-4 rounded-2xl bg-white p-6 ring-1 ring-black/5 md:grid-cols-4">
          <Field label="Sector">
            <select className={input} value={sector} onChange={(event) => setSector(event.target.value)}>
              {visible.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </Field>
          <Field label="Role">
            <select className={input} value={role} onChange={(event) => setRole(event.target.value)}>
              {roles.map((item) => <option key={item.title}>{item.title}</option>)}
            </select>
          </Field>
          <Field label="Emirate">
            <select className={input} value={emirate} onChange={(event) => setEmirate(event.target.value as (typeof salaryPlaces)[number])}>
              {salaryPlaces.map((item) => <option key={item}>{item}</option>)}
            </select>
          </Field>
          <Field label="Experience">
            <select className={input} value={experience} onChange={(event) => setExperience(event.target.value as ExperienceId)}>
              {experienceLevels.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </Field>
        </div>
      </section>
      <section className="mx-auto max-w-6xl space-y-8 px-6 pb-24">
        <MarketScan />
        <ul className="grid gap-3 md:grid-cols-2">{packageNotes.map((note) => <li key={note} className="rounded-2xl bg-white p-4 text-sm ring-1 ring-black/5">{note}</li>)}</ul>
        <article className="rounded-2xl bg-navy-900 p-8 text-sand-50">
          <div className="text-[10px] font-semibold tracking-widest text-gold-500 uppercase">AED / month · {quote.year}</div>
          <h2 className="font-display mt-2 text-4xl font-medium">{quote.focus.title}</h2>
          <p className="mt-2 text-sand-50/70">{quote.sector} · {quote.emirate} · {quote.experienceLabel}</p>
          <p className="font-display mt-6 text-5xl">{money(quote.focus.low)} – {money(quote.focus.high)}</p>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-sand-50/75">{quote.note}</p>
          <button type="button" className="mt-6 rounded-xl bg-gold-600 px-5 py-3 text-sm font-semibold text-navy-950 disabled:opacity-60" disabled={pending} onClick={() => void personalize()}>{pending ? "Writing a brief…" : "Personalize this range"}</button>
        </article>
        <div className="grid gap-3 md:grid-cols-2">
          {quote.roles.map((item) => (
            <article key={item.title} className={`rounded-2xl bg-white p-5 ring-1 ${item.title === quote.focus.title ? "ring-gold-600" : "ring-black/5"}`}>
              <h3 className="font-display mt-0 text-xl">{item.title}</h3>
              <p className="mb-0 text-lg font-semibold">AED {money(item.low)} – {money(item.high)} <span className="text-sm font-normal text-navy-900/50">/ month</span></p>
            </article>
          ))}
        </div>
        {note && <div className="rounded-xl border border-gold-600/40 bg-white p-4 text-sm">{note} The ranges above stay available.</div>}
        {insight && (
          <div className="grid gap-4 md:grid-cols-3">
            <Card title="In-demand skills" items={insight.inDemandSkills} />
            <Card title="What recruiters check" items={insight.recruiterExpectations} />
            <Card title="Hiring notes" items={insight.hiringTrends} />
            <p className="md:col-span-3 text-sm text-navy-900/70">{insight.salaryGuidance}</p>
          </div>
        )}
      <section className="rounded-2xl bg-navy-950 p-8 text-sand-50">
          <h2 className="font-display text-3xl text-gold-500">Legal disclaimer and official sources</h2>
          <p className="mb-0 text-sm leading-relaxed text-sand-50/80">{legalDisclaimer}</p>
        </section>
      </section>
      <SiteFooter />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><div className="mb-2 text-[10px] font-semibold tracking-widest text-navy-900/50 uppercase">{label}</div>{children}</label>;
}
function Card({ title, items }: { title: string; items: string[] }) {
  return <article className="rounded-2xl bg-white p-5 ring-1 ring-black/5"><h3 className="font-display mt-0 text-xl">{title}</h3><ul className="space-y-2 ps-4 text-sm">{items.map((item) => <li key={item}>{item}</li>)}</ul></article>;
}
