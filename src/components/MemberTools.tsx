import { useEffect, useState } from "react";
import { postAi } from "../lib/ai-client";
import { publicError } from "../lib/public-error";
import type { CV } from "../lib/builder-model";

type Job = { title: string; url: string; source: string; snippet: string; score: number | null; why: string };
type JobResponse = { mode: "setup" | "live"; jobs: Job[] };

type AlertResponse = { mode?: string; saved?: boolean; record?: { phone?: string } };
type SavedAlert = { phone: string; roles: string; emirate: string; frequency: "daily" | "weekly"; savedAt: number; mode: string };

const ALERT_KEY = "cvgulfpro.whatsappAlert";
const EMIRATES = ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Ras Al Khaimah", "Fujairah", "Umm Al Quwain", "United Arab Emirates"];

/** Normalise UAE mobile numbers: 050…, 971…, 00971…, +971… → +9715XXXXXXXX (or "" if invalid). */
export function normaliseUaeMobile(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = "971" + digits.slice(1);
  if (digits.length === 9 && digits.startsWith("5")) digits = "971" + digits;
  if (!/^9715\d{8}$/.test(digits)) return "";
  return "+" + digits;
}

function readSavedAlert(): SavedAlert | null {
  try {
    const raw = localStorage.getItem(ALERT_KEY);
    return raw ? (JSON.parse(raw) as SavedAlert) : null;
  } catch {
    return null;
  }
}

export function WhatsAppJobAlerts({ defaultRole = "" }: { defaultRole?: string }) {
  const [phone, setPhone] = useState("+971");
  const [roles, setRoles] = useState(defaultRole);
  const [emirate, setEmirate] = useState("Dubai");
  const [frequency, setFrequency] = useState<"daily" | "weekly">("weekly");
  const [consent, setConsent] = useState(false);
  const [alertNote, setAlertNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<SavedAlert | null>(null);

  useEffect(() => {
    const existing = readSavedAlert();
    if (existing) {
      setSaved(existing);
      setPhone(existing.phone);
      if (existing.roles) setRoles(existing.roles);
      if (existing.emirate) setEmirate(existing.emirate);
      if (existing.frequency) setFrequency(existing.frequency);
    }
  }, []);

  async function save() {
    setError(null);
    setAlertNote(null);
    const normalised = normaliseUaeMobile(phone);
    if (!normalised) {
      setError("Enter a valid UAE mobile number, for example +971 50 123 4567.");
      return;
    }
    if (roles.trim().length < 2) {
      setError("Add at least one target role, for example Accountant.");
      return;
    }
    if (!consent) {
      setError("Please tick the box to agree to receive job alerts on WhatsApp.");
      return;
    }
    setBusy(true);
    try {
      const result = await postAi<AlertResponse>("/api/alerts/whatsapp", {
        phone: normalised,
        roles: roles.trim(),
        emirate,
        frequency,
        active: true,
      });
      const record: SavedAlert = {
        phone: result.record?.phone || normalised,
        roles: roles.trim(),
        emirate,
        frequency,
        savedAt: Date.now(),
        mode: result.mode || "demo",
      };
      try {
        localStorage.setItem(ALERT_KEY, JSON.stringify(record));
      } catch {
        // Storage may be unavailable in private browsing; confirmation still shows.
      }
      setSaved(record);
      setPhone(record.phone);
      setAlertNote(
        result.mode === "live" && result.saved
          ? "Your WhatsApp job alert is saved. You will receive " + frequency + " UAE job matches for " + record.roles + "."
          : "Your WhatsApp job alert request is saved for " + record.phone + " (" + frequency + " · " + record.emirate + "). Messages start once WhatsApp delivery is switched on.",
      );
    } catch (caught) {
      setError(publicError(caught));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    const existing = saved;
    setBusy(true);
    setError(null);
    try {
      if (existing?.mode === "live") {
        await fetch("/api/alerts/whatsapp", {
          method: "DELETE",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ phone: existing.phone }),
        });
      }
    } catch {
      // Local removal still proceeds.
    }
    try {
      localStorage.removeItem(ALERT_KEY);
    } catch {
      // ignore
    }
    setSaved(null);
    setAlertNote("Your WhatsApp job alert has been removed.");
    setConsent(false);
    setBusy(false);
  }

  return (
    <div id="whatsapp-alerts">
      <h2 className="font-display mt-0 text-2xl">WhatsApp Job Alerts</h2>
      <p className="text-sm text-navy-900/60">Get UAE job matches for your target roles on WhatsApp. Included with 49 AED lifetime access.</p>
      <label className="mt-3 block text-sm">
        <span className="text-[10px] font-bold tracking-wider uppercase">WhatsApp number (UAE)</span>
        <input className="control mt-1" dir="ltr" inputMode="tel" autoComplete="tel" placeholder="+971 50 123 4567" value={phone} onChange={(event) => setPhone(event.target.value)} />
      </label>
      <label className="mt-3 block text-sm">
        <span className="text-[10px] font-bold tracking-wider uppercase">Target roles</span>
        <input className="control mt-1" dir="auto" placeholder="Accountant, Finance Manager" value={roles} onChange={(event) => setRoles(event.target.value)} />
      </label>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="text-[10px] font-bold tracking-wider uppercase">Emirate</span>
          <select className="control mt-1" value={emirate} onChange={(event) => setEmirate(event.target.value)}>
            {EMIRATES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="block text-sm">
          <span className="text-[10px] font-bold tracking-wider uppercase">Frequency</span>
          <select className="control mt-1" value={frequency} onChange={(event) => setFrequency(event.target.value === "daily" ? "daily" : "weekly")}>
            <option value="weekly">Weekly (Mondays)</option>
            <option value="daily">Daily</option>
          </select>
        </label>
      </div>
      <label className="mt-3 flex items-start gap-2 text-xs text-navy-900/70">
        <input type="checkbox" className="mt-0.5" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
        <span>I agree to receive CV Gulf Pro job alerts on this WhatsApp number. I can stop anytime.</span>
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="rounded-xl bg-gold-600 px-4 py-2 text-sm font-semibold text-navy-950 disabled:opacity-60" disabled={busy} onClick={() => void save()}>
          {busy ? "Saving…" : saved ? "Update alert" : "Save alert"}
        </button>
        {saved && (
          <button type="button" className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-navy-900 ring-1 ring-black/10" disabled={busy} onClick={() => void remove()}>
            Remove alert
          </button>
        )}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-red-800">{error}</p>}
      {alertNote && <p role="status" className="mt-3 text-sm text-navy-900">{alertNote}</p>}
      {saved && !alertNote && (
        <p className="mt-3 text-sm text-navy-900/70">
          Saved alert: {saved.phone} · {saved.roles} · {saved.emirate} · {saved.frequency}
        </p>
      )}
    </div>
  );
}

export function MemberTools({ cv }: { cv: CV | null }) {
  const [jobs, setJobs] = useState<JobResponse | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function find() {
    if (!cv) return;
    setBusy(true);
    setNote(null);
    try {
      const result = await postAi<JobResponse>("/api/jobs/match", {
        role: cv.targetRole || cv.headline || "professional",
        emirate: "United Arab Emirates",
        summary: cv.summary,
        skills: cv.skills,
        headline: cv.headline,
        language: cv.cvLanguage,
      });
      setJobs(result);
      setNote(result.mode === "setup" ? "Live UAE jobs are not available yet. This list stays empty rather than showing made-up roles." : result.jobs.length ? "Roles found on UAE job boards." : "No matching roles were found just now.");
    } catch (caught) {
      setNote(publicError(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="grid gap-6 rounded-2xl bg-white p-6 ring-1 ring-black/5 md:grid-cols-2">
      <div>
        <h2 className="font-display mt-0 text-2xl">Live UAE Jobs</h2>
        {cv ? (
          <>
            <p className="text-sm text-navy-900/60">Matched to the CV on this page.</p>
            <button type="button" className="mt-3 rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-sand-50" disabled={busy} onClick={() => void find()}>{busy ? "Searching…" : "Find matching roles"}</button>
            {note && <p className="mt-3 text-sm text-navy-900/70">{note}</p>}
            <ul className="mt-3 space-y-2">
              {jobs?.jobs.map((job) => (
                <li key={job.url} className="rounded-xl bg-sand-50 p-3 text-sm">
                  <a href={job.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-navy-900">{job.title}</a>
                  <div className="text-xs text-navy-900/50">{job.source}{job.score != null ? " · " + job.score + "% match" : ""}</div>
                  {job.why && <p className="mb-0">{job.why}</p>}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <p className="text-sm text-navy-900/60">Build your CV to see live UAE roles ranked against your experience.</p>
            <a href="/builder" className="mt-3 inline-block rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-sand-50">Open CV Builder</a>
          </>
        )}
      </div>
      <WhatsAppJobAlerts defaultRole={cv?.targetRole || cv?.headline || ""} />
    </section>
  );
}
