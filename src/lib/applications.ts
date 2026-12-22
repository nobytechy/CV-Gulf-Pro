export const applicationStatuses = ["Applied", "Interview", "Follow-up Sent", "Offer", "Closed"] as const;
export type ApplicationStatus = (typeof applicationStatuses)[number];

export type Application = {
  id: string;
  company: string;
  role: string;
  status: ApplicationStatus;
  contact: string;
  notes: string;
  followUp: string;
  updatedAt: number;
};

const keyFor = (email: string) => "cv-gulf:applications:" + email.toLowerCase();

export function readLocalApplications(email: string): Application[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(keyFor(email)) || "[]") as Application[];
    return Array.isArray(parsed) ? parsed.filter((item) => item && typeof item.id === "string") : [];
  } catch {
    return [];
  }
}

export function writeLocalApplications(email: string, items: Application[]) {
  localStorage.setItem(keyFor(email), JSON.stringify(items));
}

export function mergeApplications(a: Application[], b: Application[]) {
  const map = new Map<string, Application>();
  for (const item of [...a, ...b]) {
    const prev = map.get(item.id);
    if (!prev || item.updatedAt > prev.updatedAt) map.set(item.id, item);
  }
  return [...map.values()].sort((x, y) => y.updatedAt - x.updatedAt);
}

export async function fetchRemoteApplications(): Promise<Application[] | null> {
  try {
    const response = await fetch("/api/applications", { credentials: "include" });
    if (!response.ok) return null;
    const payload = (await response.json()) as { items?: Application[] };
    return Array.isArray(payload.items) ? payload.items : null;
  } catch {
    return null;
  }
}

export async function pushRemoteApplications(items: Application[]) {
  try {
    await fetch("/api/applications", {
      method: "PUT",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ items }),
    });
  } catch {
    /* local copy is kept */
  }
}

export function newApplicationId() {
  return "app_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
