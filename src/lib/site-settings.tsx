import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { SessionUser } from "./session";

/** Mirrors server/settings.ts. The server is the real gate; this only shapes the UI. */
export type ToolMode = "free" | "signin" | "paid";
export type ToolId =
  | "cv_download"
  | "mock_interview"
  | "cv_ai"
  | "ats_match"
  | "cv_upload"
  | "cover_letter"
  | "resignation"
  | "job_search"
  | "networking_events"
  | "whatsapp_alerts";

export type SiteSettings = {
  priceUsd: string;
  priceLabel: string;
  tools: Partial<Record<ToolId, ToolMode>>;
};

const fallback: SiteSettings = {
  priceUsd: "13.50",
  priceLabel: "49 AED",
  tools: { cv_download: "paid", mock_interview: "paid", networking_events: "signin", whatsapp_alerts: "signin" },
};

const SettingsContext = createContext<SiteSettings>(fallback);

export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(fallback);
  useEffect(() => {
    let cancel = false;
    fetch("/api/settings")
      .then((response) => (response.ok ? response.json() : null))
      .then((value: SiteSettings | null) => {
        if (!cancel && value?.tools) setSettings({ ...fallback, ...value });
      })
      .catch(() => undefined);
    return () => {
      cancel = true;
    };
  }, []);
  return <SettingsContext.Provider value={settings}>{children}</SettingsContext.Provider>;
}

export function useSiteSettings() {
  return useContext(SettingsContext);
}

/**
 * What the user still needs before using a tool:
 * null = go ahead, "signin" = needs an account, "paid" = needs Lifetime Access.
 */
export function toolGate(settings: SiteSettings, tool: ToolId, user: SessionUser | null): "signin" | "paid" | null {
  const mode = settings.tools[tool] ?? "free";
  if (mode === "free") return null;
  if (!user) return mode === "paid" ? "paid" : "signin";
  if (mode === "paid" && !user.unlocked) return "paid";
  return null;
}

/** "49 AED (about $13.50)" */
export function priceText(settings: SiteSettings) {
  return `${settings.priceLabel} (about $${settings.priceUsd})`;
}
