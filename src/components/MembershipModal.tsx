import { useState } from "react";
import { Link } from "react-router-dom";
import type { SessionUser } from "../lib/session";
import { priceText, useSiteSettings } from "../lib/site-settings";

const perks = [
  "Unlimited English and Arabic PDF and Word CV downloads",
  "Classic, Modern, and Creative UAE templates",
  "AI CV, cover letter & resignation writing assistant",
  "Live matched UAE jobs across 7 major boards",
  "Live virtual mock interview with instant scorecard",
  "25-sector Salary Guide & 17-page UAE Relocation Guide",
];

export function MembershipModal({
  open,
  onClose,
  user,
  busy,
  error,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  user: SessionUser | null;
  busy: boolean;
  error: string | null;
  onSubmit: (input: { mode: "signup" | "login" | "unlock"; name: string; email: string; password: string }) => void;
}) {
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState(user?.email ?? "");
  const [password, setPassword] = useState("");
  const settings = useSiteSettings();
  if (!open) return null;
  const price = priceText(settings);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-navy-950/60 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="lifetime-title" className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-sand-50 p-8 text-center text-navy-900 shadow-2xl ring-1 ring-black/10" onClick={(event) => event.stopPropagation()}>
        <p className="text-[11px] font-semibold tracking-widest text-gold-700 uppercase">Once-off · no subscription</p>
        <h2 id="lifetime-title" className="font-display mt-3 text-4xl font-medium">{settings.priceLabel} Once-Off — Lifetime Access</h2>
        <p className="mt-4 text-sm leading-relaxed text-navy-900/70">Pay once for life via PayNow: {price}, charged in US dollars. Unlimited downloads and member tools stay tied to your account.</p>
        <ul className="mx-auto mt-6 max-w-md space-y-2 text-start text-sm">
          {perks.map((item) => <li key={item} className="rounded-lg bg-white px-3 py-2 ring-1 ring-black/5">{item}</li>)}
        </ul>
        {user ? (
          <p className="mt-5 text-sm">Signed in as <span className="font-semibold">{user.email}</span>. Complete the {price} PayNow checkout to activate Lifetime Access.</p>
        ) : (
          <div className="mt-5 space-y-3 text-start">
            <p className="text-center text-sm">Create an account, or log in, so your Lifetime Access is saved to you.</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={`rounded-lg py-2 text-sm ${mode === "signup" ? "bg-navy-900 text-sand-50" : "bg-white ring-1 ring-black/10"}`} onClick={() => setMode("signup")}>Create account</button>
              <button type="button" className={`rounded-lg py-2 text-sm ${mode === "login" ? "bg-navy-900 text-sand-50" : "bg-white ring-1 ring-black/10"}`} onClick={() => setMode("login")}>Log in</button>
            </div>
            {mode === "signup" && <input aria-label="Name" placeholder="Name" className="control" value={name} onChange={(event) => setName(event.target.value)} />}
            <input aria-label="Email" type="email" placeholder="Email" className="control" value={email} onChange={(event) => setEmail(event.target.value)} />
            <input aria-label="Password" type="password" placeholder="Password" className="control" value={password} onChange={(event) => setPassword(event.target.value)} />
            {mode === "login" && <Link to="/forgot-password" className="block text-center text-xs font-semibold text-gold-700" onClick={onClose}>Forgot password?</Link>}
          </div>
        )}
        <p className="mt-5 text-xs leading-relaxed text-navy-900/55">Secure once-off PayNow checkout by Visa or Mastercard. Your bank statement may show Sisonke Hydro-Luxury, the company behind CV Gulf Pro. Lifetime Access activates automatically once PayNow confirms the payment.</p>
        {error && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-950 ring-1 ring-amber-200">{error}</p>}
        <div className="mt-6 flex flex-col gap-2">
          <button type="button" disabled={busy} className="rounded-xl bg-gold-600 px-6 py-3 text-sm font-semibold text-navy-950 disabled:opacity-60" onClick={() => onSubmit(user ? { mode: "unlock", name: user.name, email: user.email, password: "" } : { mode, name, email, password })}>
            {busy ? "Starting PayNow checkout…" : user ? `Pay ${price} with PayNow` : mode === "signup" ? "Create account & proceed to PayNow" : "Log in & proceed to PayNow"}
          </button>
          <button type="button" className="rounded-xl bg-white px-6 py-3 text-sm ring-1 ring-black/10" onClick={onClose}>Not now</button>
          <Link to="/support" className="text-xs font-semibold text-gold-700" onClick={onClose}>Questions about Lifetime Access? Contact support@cvgulfpro.com</Link>
        </div>
      </div>
    </div>
  );
}
