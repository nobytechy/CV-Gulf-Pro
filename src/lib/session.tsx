import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";

export type SessionUser = { id: string; email: string; name: string; unlocked: boolean };

type AuthApi = {
  user: SessionUser | null;
  ready: boolean;
  signup: (input: { name: string; email: string; password: string }) => Promise<SessionUser>;
  login: (input: { email: string; password: string }) => Promise<SessionUser>;
  logout: () => Promise<void>;
  unlock: () => Promise<SessionUser>;
  refresh: () => Promise<SessionUser | null>;
  forgotPassword: (email: string) => Promise<string>;
  resetPassword: (input: { token: string; password: string }) => Promise<SessionUser>;
  /** True while we confirm a payment after returning from PayNow. */
  confirmingPayment: boolean;
};

const PENDING_REF = "cvgulf:pending-payment";

const AuthContext = createContext<AuthApi | null>(null);

async function send(path: string, body?: unknown) {
  const response = await fetch(path, {
    method: body ? "POST" : "GET",
    credentials: "include",
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = (await response.json().catch(() => ({}))) as {
    user?: SessionUser | null;
    error?: string;
    redirectUrl?: string;
    alreadyUnlocked?: boolean;
    reference?: string;
    message?: string;
  };
  if (!response.ok) throw new Error(payload.error || "Please try again.");
  return payload;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);
  const [confirmingPayment, setConfirmingPayment] = useState(false);

  async function refresh() {
    try {
      const payload = await send("/api/auth/me");
      const next = payload.user ?? null;
      setUser(next);
      return next;
    } catch {
      setUser(null);
      return null;
    }
  }

  useEffect(() => {
    let cancel = false;
    send("/api/auth/me")
      .then((payload) => {
        if (!cancel) setUser(payload.user ?? null);
      })
      .catch(() => {
        if (!cancel) setUser(null);
      })
      .finally(() => {
        if (!cancel) setReady(true);
      });
    return () => {
      cancel = true;
    };
  }, []);

  // Back from PayNow: confirm the payment with the server (which asks PayNow),
  // so a slow webhook never leaves a paying customer looking unpaid.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    let stored: string | null = null;
    try {
      stored = sessionStorage.getItem(PENDING_REF);
    } catch {
      stored = null;
    }
    const reference = params.get("ref") || (params.get("payment") === "return" ? stored : null);
    if (!reference) return;
    let cancel = false;
    setConfirmingPayment(true);
    const clean = () => {
      try {
        sessionStorage.removeItem(PENDING_REF);
      } catch {
        /* empty */
      }
      const url = new URL(window.location.href);
      url.searchParams.delete("ref");
      url.searchParams.delete("payment");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    };
    (async () => {
      for (let attempt = 0; attempt < 30 && !cancel; attempt += 1) {
        try {
          const response = await fetch(`/api/payments/paynow/status?ref=${encodeURIComponent(reference)}`, { credentials: "include" });
          const payload = (await response.json().catch(() => ({}))) as { status?: string; unlocked?: boolean };
          if (payload.unlocked) {
            await refresh();
            toast.success("Payment received. Lifetime Access is now active on your account.");
            clean();
            return;
          }
          if (payload.status === "failed" || payload.status === "unknown" || response.status === 401) {
            if (payload.status === "failed") toast.error("The payment was not completed. You have not been charged for Lifetime Access.");
            clean();
            return;
          }
        } catch {
          /* retry */
        }
        await new Promise((resolve) => setTimeout(resolve, attempt < 10 ? 3000 : 6000));
      }
      if (!cancel) {
        toast.message("We are still waiting for PayNow to confirm your payment. This page will update when you refresh; contact support if it takes more than 10 minutes.");
        clean();
      }
    })().finally(() => {
      if (!cancel) setConfirmingPayment(false);
    });
    return () => {
      cancel = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const api: AuthApi = {
    user,
    ready,
    refresh,
    confirmingPayment,
    async forgotPassword(email) {
      const payload = await send("/api/auth/forgot", { email });
      return payload.message || "If that email has an account, a reset link is on its way.";
    },
    async resetPassword(input) {
      const payload = await send("/api/auth/reset", input);
      const next = payload.user;
      if (!next) throw new Error("The password could not be reset.");
      setUser(next);
      return next;
    },
    async signup(input) {
      const payload = await send("/api/auth/signup", input);
      const next = payload.user;
      if (!next) throw new Error("The account could not be created.");
      setUser(next);
      return next;
    },
    async login(input) {
      const payload = await send("/api/auth/login", input);
      const next = payload.user;
      if (!next) throw new Error("That email and password do not match an account.");
      setUser(next);
      return next;
    },
    async logout() {
      await send("/api/auth/logout", {});
      setUser(null);
    },
    async unlock() {
      const payload = await send("/api/payments/paynow/initiate", {});
      if (payload.alreadyUnlocked) {
        const refreshed = await refresh();
        if (refreshed?.unlocked) return refreshed;
      }
      if (payload.redirectUrl) {
        try {
          if (payload.reference) sessionStorage.setItem(PENDING_REF, payload.reference);
        } catch {
          /* empty */
        }
        window.location.href = payload.redirectUrl;
        // The page is leaving for PayNow. Never resolve, so callers cannot carry on
        // (for example, starting the paid download) before payment is confirmed.
        return new Promise<SessionUser>(() => undefined);
      }
      throw new Error(payload.error || "Checkout could not be started. Contact support@cvgulfpro.com for assistance.");
    },
  };

  return <AuthContext.Provider value={api}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("Auth is unavailable.");
  return value;
}
