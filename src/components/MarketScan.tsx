import { useState } from "react";
import { postAi } from "../lib/ai-client";
import { publicError } from "../lib/public-error";
import { inferSalary } from "../lib/salary-benchmarks";

type Job = {
  title: string;
  company: string;
  emirate: string;
  salary: string;
  workMode: string;
  url: string;
  source: string;
  requirements: string;
};

type Search = { mode: "setup" | "live"; jobs: Job[]; notice?: string };

function money(value: number) {
  return new Intl.NumberFormat("en-AE").format(value);
}

export function MarketScan() {
  const [text, setText] = useState("");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const bands = text.trim().length > 2 ? inferSalary(text) : [];

  async function scan() {
    setBusy(true);
    setError(null);
    try {
      const result = await postAi<Search>("/api/jobs/search", { role: text, emirate: "United Arab Emirates" });
      setJobs(result.jobs ?? []);
      setNotice(result.mode === "setup" ? "Live UAE jobs are not available yet. The salary ranges below are planning figures, not scraped offers." : result.notice || (result.jobs.length ? "Individual UAE postings for this search." : "No individual postings were returned."));
    } catch (caught) {
      setJobs([]);
      setError(publicError(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl bg-white p-6 ring-1 ring-black/5">
      <p className="text-[11px] font-semibold tracking-widest text-gold-700 uppercase">Live market salary & job scan</p>
      <h2 className="font-display mt-2 text-3xl">Search a role, or paste the posting.</h2>
      <textarea className="control mt-4 min-h-28" placeholder="Finance Manager, or paste a full job description" value={text} onChange={(event) => setText(event.target.value)} />
      <button type="button" className="mt-4 rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-sand-50 disabled:opacity-60" disabled={busy || text.trim().length < 2} onClick={() => void scan()}>{busy ? "Scanning…" : "Scan UAE market"}</button>
      {error && <p className="mt-3 text-sm text-red-800">{error}</p>}
      {notice && <p className="mt-3 text-sm text-navy-900/70">{notice}</p>}
      {bands[0] && (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {bands.map((band) => (
            <article key={band.experience} className="rounded-xl bg-sand-50 p-4 ring-1 ring-black/5">
              <div className="text-[10px] font-semibold tracking-widest text-gold-700 uppercase">{band.experienceLabel}</div>
              <div className="mt-2 text-sm font-semibold">{band.focus.title}</div>
              <div className="mt-1 text-lg">AED {money(band.focus.low)} – {money(band.focus.high)}</div>
              <p className="mb-0 text-xs text-navy-900/60">{band.sector}</p>
            </article>
          ))}
        </div>
      )}
      <ul className="mt-6 grid gap-3">
        {jobs.map((job) => (
          <li key={job.url} className="rounded-xl bg-sand-50 p-4">
            <a className="font-semibold text-navy-900" href={job.url}>{job.title}</a>
            <div className="text-xs text-navy-900/55">{[job.company, job.emirate, job.workMode, job.salary, job.source].filter(Boolean).join(" · ")}</div>
            {job.requirements && <p className="mb-0 mt-2 text-sm">{job.requirements}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
