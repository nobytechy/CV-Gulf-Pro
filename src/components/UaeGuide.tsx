import { useState } from "react";
import { toast } from "sonner";
import { SiteFooter, SiteHeader, PhotoBanner } from "./SiteHeader";
import { deliverFile } from "../lib/export/download";
import { airports, attestationSteps, bankEssentials, climateRows, conductRules, digitalPlatforms, emergencyLines, emiratesGuide, foreword, intercityBuses, labourRules, legalDisclaimer, middayBreak, networkingPlaybook, newcomerEssentials, partTimePermit, populationNote, rentDisclaimer, simRegistration, starterNote, taxiLines, tenancyTips, uaeBanks, unemployedPlaybook, visaMethod, visaPathways, workCalendar } from "../lib/uae-guide";

const tabs = [
  { id: "visas", label: "Visas" },
  { id: "emirates", label: "Emirates & rents" },
  { id: "labour", label: "Labour & part-time" },
  { id: "unemployed", label: "If you are unemployed" },
  { id: "hiring", label: "Getting hired" },
  { id: "banks", label: "Banks" },
  { id: "airports", label: "Airports" },
  { id: "daily", label: "Daily life" },
  { id: "taxis", label: "Taxis & buses" },
  { id: "emergency", label: "Emergency" },
] as const;

export function UaeGuide() {
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    try {
      const blob = await import("../lib/export/uae-guide-pdf").then(({ generateGuidePdf }) => generateGuidePdf());
      await deliverFile(blob, "CV-Gulf-Pro-UAE-Visa-Relocation-Guide-2026.pdf");
      toast.success("Your guide is downloading.");
    } catch {
      toast.error("The guide could not be prepared. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-sand-50 text-navy-900">
      <SiteHeader />
      <PhotoBanner image="/images/abu-dhabi-corniche.jpg" title="UAE Visa & Relocation Guide" lede={foreword} />
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8">
        <nav className="flex flex-wrap gap-2" aria-label="Guide sections">
          {tabs.map((tab) => (
            <a key={tab.id} href={`#${tab.id}`} className="rounded-full bg-white px-4 py-2 text-sm font-semibold ring-1 ring-black/10 transition hover:bg-navy-900 hover:text-sand-50">{tab.label}</a>
          ))}
        </nav>
        <button type="button" className="rounded-xl bg-gold-600 px-5 py-3 text-sm font-semibold text-navy-950 disabled:opacity-60" disabled={busy} onClick={() => void download()}>{busy ? "Preparing the PDF…" : "Download Complete UAE Visa & Relocation Guide (PDF)"}</button>
      </div>
      <div className="mx-auto grid max-w-6xl gap-12 px-6 pb-20">
        <section id="visas" className="scroll-mt-28">
          <h2 className="font-display text-4xl">Visa pathways and estimated costs</h2>
          <p className="max-w-3xl text-navy-900/70">Every fee below is labeled estimated. Authorities revise schedules, and a typing centre adds its own charge.</p>
          <div className="mt-6 grid gap-4">
            {visaPathways.map((item) => (
              <article key={item.name} className="rounded-2xl bg-white p-6 ring-1 ring-black/5">
                <h3 className="font-display mt-0 text-2xl">{item.name}</h3>
                <p>{item.who}</p>
                <p className="text-sm"><span className="font-semibold">Estimated. </span>{item.cost}</p>
                <p className="mb-0 text-sm text-navy-900/70">{item.steps}</p>
              </article>
            ))}
          </div>
          <ol className="mt-6 grid gap-2 sm:grid-cols-5">
            {visaMethod.map((step, index) => (
              <li key={step} className="rounded-xl bg-navy-950 p-4 text-sm text-sand-50"><span className="text-gold-500">{index + 1}</span> {step}</li>
            ))}
          </ol>
        </section>
        <section id="emirates" className="scroll-mt-28">
          <h2 className="font-display text-4xl">All seven emirates</h2>
          <p className="text-sm text-navy-900/70">{rentDisclaimer}</p>
          <div className="mt-6 grid gap-6">
            {emiratesGuide.map((emirate) => (
              <article key={emirate.name} className="rounded-2xl bg-white p-6 ring-1 ring-black/5">
                <h3 className="font-display mt-0 text-3xl">{emirate.name}</h3>
                <p>{emirate.lifestyle}</p>
                <p className="text-sm"><span className="font-semibold">Business hubs. </span>{emirate.hubs}</p>
                <p className="text-sm"><span className="font-semibold">Commuting. </span>{emirate.commute}</p>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[36rem] text-left text-sm">
                    <thead><tr className="border-b border-gold-600 text-[10px] tracking-widest uppercase"><th className="py-2">Area</th><th>Studio / year</th><th>1-bed / year</th><th>2-bed / year</th></tr></thead>
                    <tbody>
                      {emirate.rents.map((row) => (
                        <tr key={row.area} className="border-b border-black/5"><td className="py-2 font-medium">{row.area}</td><td>{row.studio}</td><td>{row.oneBed}</td><td>{row.twoBed}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
            ))}
          </div>
          <ul className="mt-4 space-y-2 text-sm">{tenancyTips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
        </section>
        <section id="labour" className="scroll-mt-28">
          <h2 className="font-display text-4xl">Labour law and part-time work</h2>
          <article className="mt-6 rounded-2xl bg-navy-950 p-6 text-sand-50"><h3 className="font-display mt-0 text-2xl text-gold-500">{partTimePermit.title}</h3><p className="mb-0 text-sm">{partTimePermit.body}</p></article>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {labourRules.map((rule) => (
              <article key={rule.title} className="rounded-2xl bg-white p-5 ring-1 ring-black/5"><h3 className="font-display mt-0 text-xl">{rule.title}</h3><p className="mb-0 text-sm">{rule.body}</p></article>
            ))}
          </div>
        </section>
        <section id="unemployed" className="scroll-mt-28">
          <h2 className="font-display text-4xl">When you are unemployed</h2>
          <div className="mt-6 grid gap-4">{unemployedPlaybook.map((item) => <article key={item.title} className="rounded-2xl bg-white p-5 ring-1 ring-black/5"><h3 className="font-display mt-0 text-xl">{item.title}</h3><p className="mb-0 text-sm">{item.body}</p></article>)}</div>
        </section>
        <section id="hiring" className="scroll-mt-28">
          <h2 className="font-display text-4xl">How to get hired, and how to stay safe</h2>
          <div className="mt-6 grid gap-4">{networkingPlaybook.map((item) => <article key={item.title} className="rounded-2xl bg-white p-5 ring-1 ring-black/5"><h3 className="font-display mt-0 text-xl">{item.title}</h3><p className="mb-0 text-sm">{item.body}</p></article>)}</div>
        </section>
        <section id="banks" className="scroll-mt-28">
          <h2 className="font-display text-4xl">Banks and opening an account</h2>
          <div className="mt-6 grid gap-3 md:grid-cols-2">{uaeBanks.map((bank) => <article key={bank.name} className="rounded-2xl bg-white p-4 ring-1 ring-black/5"><h3 className="font-display mt-0 text-lg">{bank.name}</h3><p className="mb-0 text-sm">{bank.note}</p></article>)}</div>
          <ul className="mt-4 space-y-2 text-sm">{bankEssentials.map((line) => <li key={line}>{line}</li>)}</ul>
        </section>
        <section id="airports" className="scroll-mt-28">
          <h2 className="font-display text-4xl">International airports</h2>
          <div className="mt-6 grid gap-3 md:grid-cols-2">{airports.map((airport) => <article key={airport.code} className="rounded-2xl bg-white p-4 ring-1 ring-black/5"><h3 className="font-display mt-0 text-lg">{airport.code} — {airport.name}</h3><p className="mb-0 text-sm">{airport.note}</p></article>)}</div>
        </section>
        <section id="people" className="scroll-mt-28">
          <h2 className="font-display text-4xl">Who lives here</h2>
          <p className="max-w-3xl text-sm">{populationNote}</p>
          <p className="max-w-3xl text-sm">{starterNote} <a className="font-semibold text-gold-700" href="/signup">Create an account</a></p>
        </section>
        <section id="platforms" className="scroll-mt-28">
          <h2 className="font-display text-4xl">Apps to install on day one</h2>
          <div className="mt-6 grid gap-3 md:grid-cols-2">{digitalPlatforms.map((item) => <article key={item.name} className="rounded-2xl bg-white p-4 ring-1 ring-black/5"><h3 className="font-display mt-0 text-lg">{item.name}</h3><p className="mb-0 text-sm">{item.note}</p></article>)}</div>
          <h3 className="font-display mt-8 text-2xl">SIM cards</h3>
          <p className="text-sm">{simRegistration}</p>
          <h3 className="font-display mt-8 text-2xl">Attesting documents</h3>
          <ol className="space-y-2 text-sm">{attestationSteps.map((step, index) => <li key={step}>{index + 1}. {step}</li>)}</ol>
        </section>
        <section id="daily" className="scroll-mt-28">
          <h2 className="font-display text-4xl">Workweek, Ramadan, and the first weeks</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">{workCalendar.map((item) => <article key={item.title} className="rounded-2xl bg-white p-5 ring-1 ring-black/5"><h3 className="font-display mt-0 text-xl">{item.title}</h3><p className="mb-0 text-sm">{item.body}</p></article>)}{newcomerEssentials.map((item) => <article key={item.title} className="rounded-2xl bg-white p-5 ring-1 ring-black/5"><h3 className="font-display mt-0 text-xl">{item.title}</h3><p className="mb-0 text-sm">{item.body}</p></article>)}</div>
        <h3 className="font-display mt-8 text-2xl">Conduct</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-2">{conductRules.map((item) => <article key={item.title} className="rounded-2xl bg-white p-5 ring-1 ring-black/5"><h3 className="font-display mt-0 text-xl">{item.title}</h3><p className="mb-0 text-sm">{item.body}</p></article>)}</div>
          <h3 className="font-display mt-8 text-2xl">Climate</h3>
          <div className="mt-4 overflow-x-auto rounded-2xl bg-white ring-1 ring-black/5">
            <table className="w-full text-left text-sm"><tbody>{climateRows.map((row) => <tr key={row.season} className="border-b border-black/5"><td className="px-4 py-3 font-medium">{row.season}</td><td className="px-4 py-3">{row.range}</td></tr>)}</tbody></table>
          </div>
          <p className="text-sm">{middayBreak}</p>
        </section>
        <section id="taxis" className="scroll-mt-28">
          <h2 className="font-display text-4xl">Taxis, apps, and buses</h2>
          <div className="mt-6 grid gap-3">{taxiLines.map((line) => <article key={line.emirate} className="rounded-2xl bg-white p-4 ring-1 ring-black/5"><h3 className="font-display mt-0 text-lg">{line.emirate}</h3><p className="mb-0 text-sm">{line.detail}</p></article>)}</div>
          <ul className="mt-4 space-y-2 text-sm">{intercityBuses.map((line) => <li key={line}>{line}</li>)}</ul>
        </section>
        <section id="emergency" className="scroll-mt-28">
          <h2 className="font-display text-4xl">Emergency numbers and helplines</h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {emergencyLines.map((line) => (
              <article key={line.name} className="rounded-2xl bg-navy-950 p-5 text-sand-50"><div className="text-xs text-gold-500">{line.name}</div><div className="font-display mt-2 text-2xl">{line.number}</div></article>
            ))}
          </div>
        </section>
        <section id="disclaimer" className="scroll-mt-28 rounded-2xl bg-navy-950 p-8 text-sand-50">
          <h2 className="font-display text-3xl text-gold-500">Legal disclaimer and official sources</h2>
          <p className="mb-0 text-sm leading-relaxed text-sand-50/80">{legalDisclaimer}</p>
        </section>
      </div>
      <SiteFooter />
    </div>
  );
}
