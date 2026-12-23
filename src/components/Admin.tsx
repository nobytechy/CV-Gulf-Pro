import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../lib/session";

/**
 * Admin panel (/admin). Signed-in admin account + PIN (starts as 0000, must be
 * changed on first use). One screen at a time, chosen from a single Menu.
 */

type Mode = "free" | "signin" | "paid";
type Overview = {
  status: Record<string, boolean>;
  settings: { priceUsd: string; priceLabel: string; tools: Record<string, Mode>; updatedAt?: number; updatedBy?: string };
  tools: { id: string; label: string }[];
};
type Customer = { email: string; name: string; createdAt: number | null; unlocked: boolean; unlockedAt: number | null; paymentReference: string | null; note: string | null };
type Payment = { reference: string; email: string; amount: string; currency: string; status: string; createdAt: number; paidAt?: number; paynowReference?: string };
type View = "tools" | "customers" | "payments" | "status" | "activity" | "pin";

const field = "w-full rounded-lg border border-navy-900/10 bg-white px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-gold-600";
const primary = "w-full rounded-xl bg-navy-900 py-3 text-sm font-semibold text-sand-50 disabled:opacity-60";
const modes: { id: Mode; label: string }[] = [
  { id: "free", label: "Free" },
  { id: "signin", label: "Sign-in" },
  { id: "paid", label: "Paid" },
];
const views: { id: View; label: string }[] = [
  { id: "tools", label: "Tools and price" },
  { id: "customers", label: "Customers" },
  { id: "payments", label: "Payments" },
  { id: "status", label: "System status" },
  { id: "activity", label: "Activity log" },
  { id: "pin", label: "Change PIN" },
];

async function api<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const response = await fetch(`/api/admin/${path}`, {
    method: init?.method ?? (init?.body ? "POST" : "GET"),
    credentials: "include",
    headers: init?.body ? { "content-type": "application/json" } : undefined,
    body: init?.body ? JSON.stringify(init.body) : undefined,
  });
  const payload = (await response.json().catch(() => ({}))) as T & { error?: string; code?: string };
  if (!response.ok) {
    const error = new Error(payload.error || "Please try again.") as Error & { code?: string };
    error.code = payload.code;
    throw error;
  }
  return payload;
}

const date = (value?: number | null) => (value ? new Date(value).toLocaleString() : "—");

export function Admin() {
  const auth = useAuth();
  const [stage, setStage] = useState<"loading" | "pin" | "newpin" | "ready">("loading");

  const check = useCallback(async () => {
    try {
      const session = await api<{ mustChangePin: boolean }>("session");
      setStage(session.mustChangePin ? "newpin" : "ready");
    } catch {
      setStage("pin");
    }
  }, []);

  useEffect(() => {
    if (auth.ready && auth.user) void check();
  }, [auth.ready, auth.user, check]);

  if (!auth.ready) return <Frame />;
  if (!auth.user) {
    return (
      <Frame>
        <p className="text-sm text-navy-900/70">Sign in with your admin account.</p>
        <Link to="/login?next=/admin" className={`${primary} mt-6 block text-center no-underline`}>Sign in</Link>
      </Frame>
    );
  }
  if (stage === "loading") return <Frame />;
  if (stage === "pin") return <PinLogin onDone={(mustChange) => setStage(mustChange ? "newpin" : "ready")} />;
  if (stage === "newpin") return <Frame title="Set a new PIN"><ChangePin first onDone={() => setStage("ready")} /></Frame>;
  return <Panel onLocked={() => setStage("pin")} />;
}

function Frame({ title = "Admin", children }: { title?: string; children?: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-sand-50 px-5 py-10 text-navy-900">
      <div className="mx-auto max-w-md">
        <h1 className="font-display text-3xl font-medium">{title}</h1>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}

function PinLogin({ onDone }: { onDone: (mustChange: boolean) => void }) {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await api<{ mustChangePin: boolean }>("login", { body: { pin } });
      onDone(result.mustChangePin);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Please try again.");
      setPin("");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Frame>
      <form onSubmit={(event) => void submit(event)} className="space-y-4">
        <label className="block text-sm">
          <span className="text-[10px] font-bold tracking-wider uppercase">Admin PIN</span>
          <input autoFocus inputMode="numeric" type="password" autoComplete="off" maxLength={12} className={`${field} mt-1 tracking-[0.5em]`} value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))} />
        </label>
        {error && <p className="text-sm text-red-800">{error}</p>}
        <button type="submit" disabled={busy || pin.length < 4} className={primary}>{busy ? "Checking…" : "Enter"}</button>
      </form>
    </Frame>
  );
}

function ChangePin({ first = false, onDone }: { first?: boolean; onDone: () => void }) {
  const [current, setCurrent] = useState(first ? "0000" : "");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (next !== again) return setError("The new PINs do not match.");
    setBusy(true);
    setError(null);
    try {
      await api("pin", { body: { currentPin: current, newPin: next } });
      toast.success("PIN changed.");
      onDone();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  const pinInput = (label: string, value: string, set: (value: string) => void) => (
    <label className="block text-sm">
      <span className="text-[10px] font-bold tracking-wider uppercase">{label}</span>
      <input inputMode="numeric" type="password" autoComplete="off" maxLength={12} className={`${field} mt-1 tracking-[0.5em]`} value={value} onChange={(event) => set(event.target.value.replace(/\D/g, ""))} />
    </label>
  );
  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-4">
      {first && <p className="text-sm text-navy-900/70">The starting PIN 0000 must be replaced. Use 6 to 12 digits, no repeats like 111111 and no runs like 123456.</p>}
      {!first && pinInput("Current PIN", current, setCurrent)}
      {pinInput("New PIN", next, setNext)}
      {pinInput("New PIN again", again, setAgain)}
      {error && <p className="text-sm text-red-800">{error}</p>}
      <button type="submit" disabled={busy || next.length < 6} className={primary}>{busy ? "Saving…" : "Save PIN"}</button>
    </form>
  );
}

function Panel({ onLocked }: { onLocked: () => void }) {
  const [view, setView] = useState<View>("tools");
  const [menu, setMenu] = useState(false);
  const title = views.find((item) => item.id === view)?.label ?? "Admin";
  async function logout() {
    await api("logout", { body: {} }).catch(() => undefined);
    onLocked();
  }
  return (
    <div className="min-h-screen bg-sand-50 pb-16 text-navy-900">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-navy-900/10 bg-sand-50/95 px-5 py-4 backdrop-blur">
        <h1 className="text-lg font-semibold">{title}</h1>
        <button type="button" className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-semibold text-sand-50" onClick={() => setMenu(true)}>Menu</button>
      </header>
      {menu && (
        <div className="fixed inset-0 z-20 bg-navy-950/50" onClick={() => setMenu(false)}>
          <nav className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-white p-4 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            {views.map((item) => (
              <button key={item.id} type="button" className={`block w-full rounded-xl px-4 py-3.5 text-start text-base ${item.id === view ? "bg-sand-100 font-semibold" : ""}`} onClick={() => { setView(item.id); setMenu(false); }}>{item.label}</button>
            ))}
            <button type="button" className="mt-2 block w-full rounded-xl px-4 py-3.5 text-start text-base text-red-800" onClick={() => void logout()}>Lock admin</button>
          </nav>
        </div>
      )}
      <main className="mx-auto max-w-xl px-5 pt-6">
        {view === "tools" && <ToolsView onLocked={onLocked} />}
        {view === "customers" && <CustomersView onLocked={onLocked} />}
        {view === "payments" && <PaymentsView onLocked={onLocked} />}
        {view === "status" && <StatusView onLocked={onLocked} />}
        {view === "activity" && <ActivityView onLocked={onLocked} />}
        {view === "pin" && <ChangePin onDone={() => setView("tools")} />}
      </main>
    </div>
  );
}

function useAdminLoad<T>(path: string, onLocked: () => void) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await api<T>(path));
    } catch (caught) {
      const code = (caught as { code?: string }).code;
      if (code === "admin_required") return onLocked();
      setError(caught instanceof Error ? caught.message : "Could not load.");
    }
  }, [path, onLocked]);
  useEffect(() => {
    void load();
  }, [load]);
  return { data, error, reload: load, setData };
}

function ToolsView({ onLocked }: { onLocked: () => void }) {
  const { data, error } = useAdminLoad<Overview>("overview", onLocked);
  const [draft, setDraft] = useState<Overview["settings"] | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (data) setDraft(data.settings);
  }, [data]);
  if (error) return <p className="text-sm text-red-800">{error}</p>;
  if (!data || !draft) return <p className="text-sm text-navy-900/60">Loading…</p>;
  const changed = JSON.stringify(draft) !== JSON.stringify(data.settings);
  async function save() {
    if (!draft) return;
    setBusy(true);
    try {
      await api("settings", { method: "PUT", body: { priceUsd: draft.priceUsd, priceLabel: draft.priceLabel, tools: draft.tools } });
      toast.success("Saved. Changes reach all users within a minute.");
      data!.settings = draft;
      setDraft({ ...draft });
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-6">
      <section className="space-y-3 rounded-2xl bg-white p-5 ring-1 ring-black/5">
        <label className="block text-sm">
          <span className="text-[10px] font-bold tracking-wider uppercase">Price charged (USD)</span>
          <input inputMode="decimal" className={`${field} mt-1`} value={draft.priceUsd} onChange={(event) => setDraft({ ...draft, priceUsd: event.target.value })} />
        </label>
        <label className="block text-sm">
          <span className="text-[10px] font-bold tracking-wider uppercase">Price shown to customers</span>
          <input className={`${field} mt-1`} value={draft.priceLabel} onChange={(event) => setDraft({ ...draft, priceLabel: event.target.value })} />
        </label>
      </section>
      <section className="divide-y divide-navy-900/5 rounded-2xl bg-white ring-1 ring-black/5">
        {data.tools.map((tool) => (
          <div key={tool.id} className="p-4">
            <p className="text-sm font-medium">{tool.label}</p>
            <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-sand-100 p-1">
              {modes.map((mode) => (
                <button key={mode.id} type="button" className={`rounded-lg py-2 text-sm ${draft.tools[tool.id] === mode.id ? "bg-navy-900 font-semibold text-sand-50" : ""}`} onClick={() => setDraft({ ...draft, tools: { ...draft.tools, [tool.id]: mode.id } })}>{mode.label}</button>
              ))}
            </div>
          </div>
        ))}
      </section>
      <p className="text-xs text-navy-900/60">Free: anyone. Sign-in: any account. Paid: Lifetime Access only.</p>
      {changed && (
        <div className="fixed inset-x-0 bottom-0 bg-sand-50/95 p-4 backdrop-blur">
          <div className="mx-auto max-w-xl"><button type="button" disabled={busy} className={primary} onClick={() => void save()}>{busy ? "Saving…" : "Save changes"}</button></div>
        </div>
      )}
    </div>
  );
}

function CustomersView({ onLocked }: { onLocked: () => void }) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const { data, error, reload } = useAdminLoad<{ customers: Customer[]; total: number }>(`customers?q=${encodeURIComponent(search)}`, onLocked);
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);
  async function change(customer: Customer) {
    const action = customer.unlocked ? "revoke" : "unlock";
    const sure = window.confirm(action === "unlock" ? `Give Lifetime Access to ${customer.email} without payment?` : `Remove Lifetime Access from ${customer.email}?`);
    if (!sure) return;
    try {
      await api("access", { body: { email: customer.email, action } });
      toast.success(action === "unlock" ? "Lifetime Access given." : "Lifetime Access removed.");
      void reload();
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Could not change access.");
    }
  }
  return (
    <div className="space-y-4">
      <input type="search" placeholder="Search by email" className={field} value={query} onChange={(event) => setQuery(event.target.value)} />
      {error && <p className="text-sm text-red-800">{error}</p>}
      {data && <p className="text-xs text-navy-900/60">{data.total} accounts in total</p>}
      <ul className="space-y-2">
        {data?.customers.map((customer) => (
          <li key={customer.email} className="flex items-center justify-between gap-3 rounded-xl bg-white p-4 ring-1 ring-black/5">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{customer.email}</p>
              <p className="text-xs text-navy-900/60">{customer.name} · joined {date(customer.createdAt)}</p>
              {customer.note && <p className="text-xs text-navy-900/60">{customer.note}</p>}
            </div>
            <button type="button" className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold ${customer.unlocked ? "bg-emerald-100 text-emerald-900" : "bg-sand-100"}`} onClick={() => void change(customer)}>
              {customer.unlocked ? "Paid ✓" : "Not paid"}
            </button>
          </li>
        ))}
      </ul>
      {data && data.customers.length === 0 && <p className="text-sm text-navy-900/60">No accounts found.</p>}
    </div>
  );
}

function PaymentsView({ onLocked }: { onLocked: () => void }) {
  const { data, error } = useAdminLoad<{ payments: Payment[] }>("payments", onLocked);
  const [filter, setFilter] = useState("");
  const rows = (data?.payments ?? []).filter((payment) => !filter || payment.status === filter);
  return (
    <div className="space-y-4">
      <select className={field} value={filter} onChange={(event) => setFilter(event.target.value)}>
        <option value="">All payments</option>
        <option value="paid">Paid</option>
        <option value="pending">Pending</option>
        <option value="failed">Failed or cancelled</option>
        <option value="refunded">Refunded</option>
        <option value="disputed">Disputed</option>
      </select>
      {error && <p className="text-sm text-red-800">{error}</p>}
      <ul className="space-y-2">
        {rows.map((payment) => (
          <li key={payment.reference} className="rounded-xl bg-white p-4 ring-1 ring-black/5">
            <div className="flex justify-between gap-3 text-sm"><span className="truncate font-medium">{payment.email}</span><span className="font-semibold">${payment.amount}</span></div>
            <p className="mt-1 text-xs text-navy-900/60">{payment.status.toUpperCase()} · {date(payment.paidAt ?? payment.createdAt)}</p>
            <p className="text-xs text-navy-900/50">{payment.reference}{payment.paynowReference ? ` · PayNow ${payment.paynowReference}` : ""}</p>
          </li>
        ))}
      </ul>
      {data && rows.length === 0 && <p className="text-sm text-navy-900/60">No payments yet.</p>}
    </div>
  );
}

const statusLabels: Record<string, string> = {
  paynowConfigured: "PayNow keys",
  paynowUrlsSet: "PayNow result and return URLs",
  storageConfigured: "Database (Upstash Redis)",
  aiConfigured: "AI writing assistant",
  firecrawlConfigured: "Live job search (Firecrawl)",
  emailConfigured: "Email (Resend)",
  whatsappConfigured: "WhatsApp alerts",
  cronSecretSet: "Daily alert schedule secret",
};

function StatusView({ onLocked }: { onLocked: () => void }) {
  const { data, error } = useAdminLoad<Overview>("overview", onLocked);
  if (error) return <p className="text-sm text-red-800">{error}</p>;
  if (!data) return <p className="text-sm text-navy-900/60">Loading…</p>;
  return (
    <ul className="divide-y divide-navy-900/5 rounded-2xl bg-white ring-1 ring-black/5">
      {Object.entries(statusLabels).map(([key, label]) => (
        <li key={key} className="flex items-center justify-between p-4 text-sm">
          <span>{label}</span>
          <span className={data.status[key] ? "font-semibold text-emerald-800" : "font-semibold text-red-800"}>{data.status[key] ? "Connected" : "Not set"}</span>
        </li>
      ))}
    </ul>
  );
}

function ActivityView({ onLocked }: { onLocked: () => void }) {
  const { data, error } = useAdminLoad<{ entries: { at: number; email: string; action: string; detail: unknown }[] }>("audit", onLocked);
  if (error) return <p className="text-sm text-red-800">{error}</p>;
  return (
    <ul className="space-y-2">
      {data?.entries.map((entry, index) => (
        <li key={`${entry.at}-${index}`} className="rounded-xl bg-white p-4 text-sm ring-1 ring-black/5">
          <p className="font-medium">{entry.action.replace(/_/g, " ")}</p>
          <p className="text-xs text-navy-900/60">{entry.email} · {date(entry.at)}</p>
        </li>
      ))}
      {data && data.entries.length === 0 && <p className="text-sm text-navy-900/60">No admin activity yet.</p>}
    </ul>
  );
}
