import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { PhotoBanner, SiteFooter, SiteHeader } from "./SiteHeader";
import { useAuth } from "../lib/session";

const input = "w-full rounded-lg border border-navy-900/10 bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold-600";

export function AuthPage() {
  const { pathname, search } = useLocation();
  const nextParam = new URLSearchParams(search).get("next") ?? "";
  const next = /^\/(?!\/)[a-z0-9\-/]*$/i.test(nextParam) ? nextParam : "/builder";
  const navigate = useNavigate();
  const auth = useAuth();
  const [tab, setTab] = useState<"login" | "signup">(pathname === "/login" ? "login" : "signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (tab === "signup") await auth.signup({ name, email, password });
      else await auth.login({ email, password });
      navigate(next);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-sand-50 text-navy-900">
      <SiteHeader />
      <PhotoBanner image="/images/dubai-marina-twilight.jpg" title="Your account" lede="School leavers, graduates, and executives keep lifetime access, saved CVs, and a video introduction on one account." />
      <main className="mx-auto grid max-w-5xl items-center gap-12 px-6 py-16 lg:grid-cols-2">
        <div>
          <p className="text-[11px] font-semibold tracking-widest text-gold-700 uppercase">49 AED once-off</p>
          <h1 className="font-display mt-3 text-5xl font-medium">Lifetime access stays with your account.</h1>
          <p className="mt-4 max-w-md text-navy-900/70">Create an account before you download. One payment covers English and Arabic PDF and Word files for the life of the account. There is no subscription.</p>
        </div>
        <form onSubmit={(event) => void submit(event)} className="rounded-2xl bg-white p-8 shadow-xl ring-1 ring-black/5">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-sand-100 p-1" role="tablist">
            <button type="button" role="tab" aria-selected={tab === "login"} className={`rounded-lg py-2 text-sm font-semibold ${tab === "login" ? "bg-white shadow" : ""}`} onClick={() => setTab("login")}>Sign in</button>
            <button type="button" role="tab" aria-selected={tab === "signup"} className={`rounded-lg py-2 text-sm font-semibold ${tab === "signup" ? "bg-white shadow" : ""}`} onClick={() => setTab("signup")}>Create account</button>
          </div>
          <div className="mt-6 space-y-4">
            {tab === "signup" && (
              <label className="block text-sm"><span className="text-[10px] font-bold tracking-wider uppercase">Name</span><input className={`${input} mt-1`} value={name} onChange={(event) => setName(event.target.value)} required /></label>
            )}
            <label className="block text-sm"><span className="text-[10px] font-bold tracking-wider uppercase">Email</span><input type="email" className={`${input} mt-1`} value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
            <label className="block text-sm"><span className="text-[10px] font-bold tracking-wider uppercase">Password</span><input type="password" minLength={tab === "signup" ? 8 : 1} className={`${input} mt-1`} value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
          </div>
          {tab === "login" && <p className="mt-3 text-end text-xs"><Link to="/forgot-password" className="font-semibold text-gold-700">Forgot password?</Link></p>}
          {error && <p className="mt-4 text-sm text-red-800">{error}</p>}
          <button type="submit" disabled={busy} className="mt-6 w-full rounded-xl bg-navy-900 py-3 text-sm font-semibold text-sand-50 disabled:opacity-60">{busy ? "Please wait…" : tab === "signup" ? "Create account" : "Log in"}</button>
          <p className="mt-4 text-center text-xs text-navy-900/50">Need help with a payment? <Link to="/support" className="font-semibold text-gold-700">Contact support</Link></p>
        </form>
      </main>
      <SiteFooter />
    </div>
  );
}
