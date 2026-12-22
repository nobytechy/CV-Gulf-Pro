import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { SiteFooter, SiteHeader } from "./SiteHeader";
import { useAuth } from "../lib/session";

const input = "w-full rounded-lg border border-navy-900/10 bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold-600";

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-sand-50 text-navy-900">
      <SiteHeader />
      <main className="mx-auto max-w-md px-6 py-20">
        <h1 className="font-display text-4xl font-medium">{title}</h1>
        <div className="mt-8 rounded-2xl bg-white p-8 shadow-xl ring-1 ring-black/5">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function ForgotPassword() {
  const auth = useAuth();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      setMessage(await auth.forgotPassword(email));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Shell title="Reset your password">
      {message ? (
        <p className="text-sm">{message}</p>
      ) : (
        <form onSubmit={(event) => void submit(event)} className="space-y-4">
          <label className="block text-sm">
            <span className="text-[10px] font-bold tracking-wider uppercase">Your account email</span>
            <input type="email" required className={`${input} mt-1`} value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          {error && <p className="text-sm text-red-800">{error}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-xl bg-navy-900 py-3 text-sm font-semibold text-sand-50 disabled:opacity-60">
            {busy ? "Sending…" : "Email me a reset link"}
          </button>
        </form>
      )}
      <p className="mt-6 text-center text-xs"><Link to="/login" className="font-semibold text-gold-700">Back to sign in</Link></p>
    </Shell>
  );
}

export function ResetPassword() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await auth.resetPassword({ token, password });
      navigate("/dashboard");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Shell title="Choose a new password">
      {!token ? (
        <p className="text-sm">This link is incomplete. <Link to="/forgot-password" className="font-semibold text-gold-700">Request a new one</Link>.</p>
      ) : (
        <form onSubmit={(event) => void submit(event)} className="space-y-4">
          <label className="block text-sm">
            <span className="text-[10px] font-bold tracking-wider uppercase">New password (8 characters or more)</span>
            <input type="password" required minLength={8} maxLength={72} className={`${input} mt-1`} value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          {error && <p className="text-sm text-red-800">{error}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-xl bg-navy-900 py-3 text-sm font-semibold text-sand-50 disabled:opacity-60">
            {busy ? "Saving…" : "Save and sign in"}
          </button>
        </form>
      )}
    </Shell>
  );
}
