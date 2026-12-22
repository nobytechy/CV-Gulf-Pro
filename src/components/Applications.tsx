import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CalendarClock, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PhotoBanner, SiteFooter, SiteHeader } from "./SiteHeader";
import { useAuth } from "../lib/session";
import {
  applicationStatuses,
  fetchRemoteApplications,
  mergeApplications,
  newApplicationId,
  pushRemoteApplications,
  readLocalApplications,
  writeLocalApplications,
  type Application,
  type ApplicationStatus,
} from "../lib/applications";

const field = "w-full rounded-lg border border-navy-900/10 bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold-600";
const blank = { company: "", role: "", status: "Applied" as ApplicationStatus, contact: "", notes: "", followUp: "" };

const badge: Record<ApplicationStatus, string> = {
  Applied: "bg-sand-100 text-navy-900",
  Interview: "bg-navy-900 text-sand-50",
  "Follow-up Sent": "bg-gold-600/20 text-gold-700",
  Offer: "bg-emerald-700 text-white",
  Closed: "bg-navy-900/10 text-navy-900/60",
};

export function Applications() {
  const auth = useAuth();
  if (!auth.ready) return <div className="min-h-screen bg-sand-50" />;
  if (!auth.user) {
    return (
      <div className="min-h-screen bg-sand-50 text-navy-900">
        <SiteHeader />
        <main className="mx-auto max-w-xl px-6 py-24 text-center">
          <p className="text-[11px] font-semibold tracking-widest text-gold-700 uppercase">Always free · No purchase needed</p>
          <h1 className="font-display text-5xl">My applications</h1>
          <p className="text-navy-900/70">Track every company, contact, interview note and next follow-up date in one place. Sign in for free so your tracker stays with your account.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/auth?next=/applications" className="inline-flex rounded-xl bg-navy-900 px-6 py-3 text-sm font-semibold text-sand-50 no-underline">Free sign-in</Link>
            <Link to="/toolkit" className="inline-flex rounded-xl bg-white px-6 py-3 text-sm font-semibold text-navy-900 no-underline ring-1 ring-black/10">Back to the toolkit</Link>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }
  return <Tracker email={auth.user.email} />;
}

function Tracker({ email }: { email: string }) {
  const [items, setItems] = useState<Application[]>(() => readLocalApplications(email));
  const [draft, setDraft] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [filter, setFilter] = useState<ApplicationStatus | "All">("All");

  useEffect(() => {
    let cancel = false;
    void fetchRemoteApplications().then((remote) => {
      if (cancel || !remote) return;
      setItems((local) => {
        const merged = mergeApplications(local, remote);
        writeLocalApplications(email, merged);
        if (merged.length !== remote.length || merged.some((item, index) => item.updatedAt !== remote[index]?.updatedAt)) void pushRemoteApplications(merged);
        return merged;
      });
    });
    return () => {
      cancel = true;
    };
  }, [email]);

  function persist(next: Application[]) {
    const sorted = [...next].sort((a, b) => b.updatedAt - a.updatedAt);
    setItems(sorted);
    writeLocalApplications(email, sorted);
    void pushRemoteApplications(sorted);
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    if (!draft.company.trim() && !draft.role.trim()) {
      toast.error("Add a company or a role.");
      return;
    }
    const now = Date.now();
    if (editing) {
      persist(items.map((item) => (item.id === editing ? { ...item, ...draft, updatedAt: now } : item)));
      toast.success("Application updated.");
    } else {
      persist([{ id: newApplicationId(), ...draft, updatedAt: now }, ...items]);
      toast.success("Application saved.");
    }
    setDraft(blank);
    setEditing(null);
  }

  function edit(item: Application) {
    setEditing(item.id);
    setDraft({ company: item.company, role: item.role, status: item.status, contact: item.contact, notes: item.notes, followUp: item.followUp });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function remove(id: string) {
    if (!window.confirm("Delete this application?")) return;
    persist(items.filter((item) => item.id !== id));
    if (editing === id) {
      setEditing(null);
      setDraft(blank);
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const shown = useMemo(() => items.filter((item) => filter === "All" || item.status === filter), [items, filter]);
  const due = items.filter((item) => item.followUp && item.followUp <= today && item.status !== "Closed" && item.status !== "Offer").length;

  return (
    <div className="min-h-screen bg-sand-50 text-navy-900">
      <SiteHeader />
      <PhotoBanner image="/images/dubai-marina-twilight.jpg" title="My applications" lede="Save contacts, interview notes and your next follow-up date. Always free." />
      <main className="mx-auto grid max-w-6xl gap-8 px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/toolkit" className="inline-flex items-center gap-2 text-sm font-semibold text-gold-700 no-underline"><ArrowLeft className="size-4" /> Back to the job-hunting toolkit</Link>
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-full bg-white px-3 py-1.5 ring-1 ring-black/5">{items.length} tracked</span>
            <span className={"rounded-full px-3 py-1.5 " + (due ? "bg-gold-600 text-navy-950" : "bg-white ring-1 ring-black/5")}>{due} follow-up{due === 1 ? "" : "s"} due</span>
          </div>
        </div>

        <form onSubmit={save} className="grid gap-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:p-8">
          <h2 className="font-display m-0 text-3xl">{editing ? "Edit application" : "Add an application"}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-1 text-xs font-semibold text-navy-900/60">Company<input className={field} value={draft.company} onChange={(e) => setDraft({ ...draft, company: e.target.value })} placeholder="e.g. Emirates Group" /></label>
            <label className="grid gap-1 text-xs font-semibold text-navy-900/60">Role<input className={field} value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })} placeholder="e.g. Finance Manager" /></label>
            <label className="grid gap-1 text-xs font-semibold text-navy-900/60">Status
              <select className={field} value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as ApplicationStatus })}>{applicationStatuses.map((status) => <option key={status}>{status}</option>)}</select>
            </label>
            <label className="grid gap-1 text-xs font-semibold text-navy-900/60">Contact name<input className={field} value={draft.contact} onChange={(e) => setDraft({ ...draft, contact: e.target.value })} placeholder="Recruiter or hiring manager" /></label>
            <label className="grid gap-1 text-xs font-semibold text-navy-900/60">Next follow-up date<input type="date" className={field} value={draft.followUp} onChange={(e) => setDraft({ ...draft, followUp: e.target.value })} /></label>
            <label className="grid gap-1 text-xs font-semibold text-navy-900/60 md:row-span-2">Interview notes<textarea rows={4} className={field} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} placeholder="Questions asked, people met, next steps promised" /></label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-sand-50"><Plus className="size-4" /> {editing ? "Save changes" : "Add application"}</button>
            {editing && <button type="button" className="rounded-xl bg-sand-100 px-5 py-2.5 text-sm font-semibold" onClick={() => { setEditing(null); setDraft(blank); }}>Cancel</button>}
          </div>
        </form>

        <section>
          <div className="flex flex-wrap gap-2">
            {(["All", ...applicationStatuses] as const).map((status) => (
              <button key={status} type="button" className={"rounded-full px-3 py-1.5 text-xs font-semibold " + (filter === status ? "bg-navy-900 text-sand-50" : "bg-white ring-1 ring-black/10")} onClick={() => setFilter(status)}>{status}</button>
            ))}
          </div>
          {shown.length === 0 && <p className="mt-6 rounded-2xl bg-white p-6 text-sm text-navy-900/60 ring-1 ring-black/5">No applications here yet. Add your first one above, then use the email templates in the <Link to="/toolkit" className="font-semibold text-gold-700">toolkit</Link> to follow up.</p>}
          <div className="mt-4 grid gap-4">
            {shown.map((item) => (
              <article key={item.id} className="grid gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5 md:grid-cols-[1fr_auto]">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display m-0 text-2xl">{item.role || "Role not set"}</h3>
                    <span className={"rounded-full px-2.5 py-1 text-[11px] font-semibold " + badge[item.status]}>{item.status}</span>
                  </div>
                  <p className="mt-1 mb-0 text-sm text-navy-900/70">{item.company || "Company not set"}{item.contact ? " · Contact: " + item.contact : ""}</p>
                  {item.followUp && <p className={"mt-2 mb-0 inline-flex items-center gap-1.5 text-xs font-semibold " + (item.followUp <= today && item.status !== "Closed" && item.status !== "Offer" ? "text-red-800" : "text-gold-700")}><CalendarClock className="size-3.5" /> Next follow-up: {new Date(item.followUp + "T00:00:00").toLocaleDateString("en-AE", { day: "numeric", month: "short", year: "numeric" })}</p>}
                  {item.notes && <p className="mt-2 mb-0 text-sm whitespace-pre-line text-navy-900/70">{item.notes}</p>}
                </div>
                <div className="flex items-start gap-2">
                  <button type="button" className="inline-flex items-center gap-1 rounded-lg bg-sand-100 px-3 py-2 text-xs font-semibold" onClick={() => edit(item)}><Pencil className="size-3.5" /> Edit</button>
                  <button type="button" className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold text-red-800" onClick={() => remove(item.id)}><Trash2 className="size-3.5" /> Delete</button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
