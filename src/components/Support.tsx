import { useState } from "react";
import { SiteFooter, SiteHeader, PhotoBanner } from "./SiteHeader";

const topics = [
  { id: "payments", label: "Payments & 49 AED Lifetime Access" },
  { id: "downloads", label: "PDF/Word Downloads" },
  { id: "account", label: "Account & Login" },
  { id: "whatsapp", label: "WhatsApp Alerts" },
  { id: "general", label: "General Inquiries" },
] as const;

const input = "w-full rounded-lg border border-navy-900/10 bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold-600";

export function Support() {
  const [topic, setTopic] = useState<(typeof topics)[number]["id"]>("payments");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  async function copyEmail() {
    await navigator.clipboard.writeText("support@cvgulfpro.com");
    setCopied(true);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const response = await fetch("/api/support", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, email, topic, message }),
      });
      const payload = (await response.json()) as { reference?: string; message?: string; error?: string };
      if (!response.ok) throw new Error(payload.error || "Please check the form and try again.");
      setStatus(`${payload.message} Reference ${payload.reference}.`);
      setMessage("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-sand-50 text-navy-900">
      <SiteHeader />
      <PhotoBanner image="/images/dubai-marina-twilight.jpg" title="Support" lede="Write to us during UAE business hours. Sunday to Thursday, 9:00–18:00 Gulf Standard Time. We usually reply within one business day." />
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="rounded-2xl bg-white p-6 ring-1 ring-black/5">
          <p className="text-[11px] font-semibold tracking-widest text-gold-700 uppercase">Email</p>
          <a href="mailto:support@cvgulfpro.com" className="font-display mt-2 block text-3xl text-navy-900">support@cvgulfpro.com</a>
          <button type="button" className="mt-4 rounded-lg bg-sand-100 px-4 py-2 text-sm font-semibold" onClick={() => void copyEmail()}>{copied ? "Copied" : "Copy email"}</button>
          <p className="mt-6 text-sm text-navy-900/70">Choose a topic, or email us directly. Payments, downloads, accounts, and WhatsApp alerts all come to the same desk.</p>
          <div className="mt-4 grid gap-2">
            {topics.map((item) => (
              <button key={item.id} type="button" onClick={() => setTopic(item.id)} className={`rounded-xl px-4 py-3 text-start text-sm ${topic === item.id ? "bg-navy-900 text-sand-50" : "bg-sand-50 ring-1 ring-black/5"}`}>{item.label}</button>
            ))}
          </div>
        </section>
        <form onSubmit={(event) => void submit(event)} className="space-y-4 rounded-2xl bg-white p-6 ring-1 ring-black/5">
          <h2 className="font-display mt-0 text-2xl">Support request</h2>
          <label className="block text-sm"><span className="text-[10px] font-bold tracking-wider uppercase">Name</span><input className={`${input} mt-1`} value={name} onChange={(event) => setName(event.target.value)} required /></label>
          <label className="block text-sm"><span className="text-[10px] font-bold tracking-wider uppercase">Email</span><input type="email" className={`${input} mt-1`} value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          <label className="block text-sm"><span className="text-[10px] font-bold tracking-wider uppercase">Topic</span>
            <select className={`${input} mt-1`} value={topic} onChange={(event) => setTopic(event.target.value as (typeof topics)[number]["id"])}>
              {topics.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>
          <label className="block text-sm"><span className="text-[10px] font-bold tracking-wider uppercase">Message</span><textarea rows={6} className={`${input} mt-1`} value={message} onChange={(event) => setMessage(event.target.value)} required minLength={10} /></label>
          {error && <p className="text-sm text-red-800">{error}</p>}
          {status && <p className="text-sm text-navy-900">{status}</p>}
          <button type="submit" disabled={busy} className="rounded-xl bg-gold-600 px-6 py-3 text-sm font-semibold text-navy-950 disabled:opacity-60">{busy ? "Sending…" : "Send request"}</button>
        </form>
      </div>
      <SiteFooter />
    </div>
  );
}
