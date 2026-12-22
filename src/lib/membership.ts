const KEY = "cv-gulf:lifetime";

export type Membership = {
  unlocked: boolean;
  source: "demo" | "paynow";
};

export function readMembership(): Membership {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "") as Partial<Membership>;
    if (parsed.unlocked === true) return { unlocked: true, source: parsed.source === "paynow" ? "paynow" : "demo" };
  } catch {
    /* empty */
  }
  return { unlocked: false, source: "demo" };
}

/** Demo only. This does not record a Paynow payment. */
export function unlockDemoMembership(): Membership {
  const value: Membership = { unlocked: true, source: "demo" };
  localStorage.setItem(KEY, JSON.stringify(value));
  return value;
}
