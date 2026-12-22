import { useMemo, useState } from "react";
import { SiteFooter, SiteHeader, PhotoBanner } from "./SiteHeader";
import { Button } from "./ui/button";
import { MemberTools } from "./MemberTools";
import { postAi } from "../lib/ai-client";
import { publicError } from "../lib/public-error";
import { loadDraftState } from "../lib/drafts";

type Search = { mode: "setup" | "live"; jobs: { title: string; url: string; source: string; snippet: string; company?: string; emirate?: string; salary?: string; workMode?: string }[]; notice?: string };

export function Jobs() {
  const cv = useMemo(() => {
    const state = loadDraftState();
    return state.drafts.find((draft) => draft.id === state.activeId)?.cv;
  }, []);
  const chips = ["Freshers & Graduates", "Entry-Level UAE Jobs", "Part-Time Jobs", "Online / Remote Jobs", "Cashier & Retail", "Car Wash & Auto", "Domestic & Caregiving", "Drivers & Delivery", "Security & Cleaning", "Teachers & Education", "Hospitality & F&B", "Healthcare", "Tech & AI", "Finance"];
  const chipQuery: Record<string, string> = {
    "Freshers & Graduates": "Fresh Graduate trainee",
    "Entry-Level UAE Jobs": "cashier cleaner security guard",
    "Part-Time Jobs": "part time promoter weekend retail",
    "Online / Remote Jobs": "remote virtual assistant online tutor",
    "Cashier & Retail": "Cashier",
    "Car Wash & Auto": "Car Washer",
    "Domestic & Caregiving": "Housemaid",
    "Drivers & Delivery": "delivery rider driver",
    "Security & Cleaning": "security guard cleaner",
    "Teachers & Education": "English Teacher",
    "Hospitality & F&B": "waiter barista",
    Healthcare: "nurse",
    "Tech & AI": "Software Engineer",
    Finance: "Finance Manager",
  };
  const [role, setRole] = useState(cv?.targetRole || cv?.headline || "");
  const [result, setResult] = useState<Search | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function search(next = role) {
    setBusy(true);
    setError(null);
    try {
      setResult(await postAi<Search>("/api/jobs/search", { role: next, emirate: "United Arab Emirates", limit: 10 }));
    } catch (caught) {
      setError(publicError(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-sand-50 text-navy-900">
      <SiteHeader />
      <PhotoBanner image="/images/dubai-difc-parallax.jpg" title="Live UAE Jobs" lede="Search live openings across major UAE job boards and match roles directly to your CV." />
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10">
                <section className="rounded-2xl bg-white p-6 ring-1 ring-black/5">
          <div className="mb-4 flex flex-wrap gap-2">{chips.map((chip) => <button key={chip} type="button" className="rounded-full bg-sand-100 px-3 py-2 text-xs font-semibold" onClick={() => { const query = chipQuery[chip] ?? chip; setRole(query); void search(query); }}>{chip}</button>)}</div>
          <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
            <label className="text-sm"><span className="text-[10px] font-bold tracking-wider uppercase">Role</span><input className="control mt-1" value={role} onChange={(event) => setRole(event.target.value)} /></label>
            <Button className="h-auto rounded-xl bg-navy-900 px-5 py-3 text-sand-50" disabled={busy || !role.trim()} onClick={() => void search()}>{busy ? "Searching…" : "Search"}</Button>
          </div>
          {error && <p className="mt-3 text-sm text-red-800">{error}</p>}
          {result?.mode === "setup" && <p className="mt-4 text-sm text-navy-900/70">Live UAE jobs are not available yet. Nothing listed here is a substitute.</p>}
          {result?.mode === "live" && result.jobs.length === 0 && <p className="mt-4 text-sm">{result.notice || "No matching roles were found just now."}</p>}
          {result?.mode === "live" && result.jobs.length > 0 && <p className="mt-4 text-sm text-navy-900/60">{result.jobs.length} live UAE {result.jobs.length === 1 ? "role" : "roles"} found. Open a role to apply on the original job board.</p>}
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {result?.jobs.map((job) => (
              <li key={job.url} className="flex flex-col rounded-xl bg-sand-50 p-4"><a className="font-semibold" href={job.url} target="_blank" rel="noopener noreferrer">{job.title}</a>{job.company && <div className="text-sm text-navy-900/80">{job.company}</div>}<div className="mt-1 flex flex-wrap gap-1.5 text-xs text-navy-900/60">{job.emirate && <span className="rounded-full bg-white px-2 py-0.5 ring-1 ring-black/5">{job.emirate}</span>}{job.salary && <span className="rounded-full bg-white px-2 py-0.5 ring-1 ring-black/5">{job.salary}</span>}{job.workMode && <span className="rounded-full bg-white px-2 py-0.5 ring-1 ring-black/5">{job.workMode}</span>}<span className="rounded-full bg-white px-2 py-0.5 ring-1 ring-black/5">{job.source}</span></div>{job.snippet && !(job.company && job.snippet.startsWith(job.company)) && <p className="mb-0 mt-2 text-sm text-navy-900/70">{job.snippet}</p>}<a className="mt-3 inline-block text-sm font-semibold text-gold-700 underline" href={job.url} target="_blank" rel="noopener noreferrer">View &amp; apply</a></li>
            ))}
          </ul>
        </section>
        <MemberTools cv={cv ?? null} />
      </div>
      <SiteFooter />
    </div>
  );
}
