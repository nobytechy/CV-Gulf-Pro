import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { route } from "../server/router";
import { computePaynowHash } from "../server/payments-paynow";
import { pinProblem } from "../server/admin";
import { templateText } from "../server/alerts";

const KEY = "test-integration-key";
const POLL = "https://www.paynow.co.zw/Interface/CheckPayment/?guid=abc";

function cookies(response: Response, jar = "") {
  const map = new Map(jar.split("; ").filter(Boolean).map((pair) => [pair.split("=")[0]!, pair] as const));
  for (const cookie of response.headers.getSetCookie()) {
    const pair = cookie.split(";")[0]!;
    map.set(pair.split("=")[0]!, pair);
  }
  return [...map.values()].filter((pair) => !pair.endsWith("=")).join("; ");
}

/** A PayNow-style url-encoded message with a valid hash. */
function signed(fields: Record<string, string>) {
  const withHash = { ...fields, hash: computePaynowHash(fields, KEY) };
  return new URLSearchParams(withHash).toString();
}

let pollReply: Record<string, string> = {};
let initiateBodies: string[] = [];

async function signup(name = "Layla Test") {
  const email = `${name.split(" ")[0]!.toLowerCase()}.${Date.now()}.${Math.random().toString(36).slice(2, 6)}@example.com`;
  const response = await route(new Request("http://local/api/auth/signup", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name, email, password: "harbor-4949" }),
  }));
  expect(response.status).toBe(201);
  return { email, jar: cookies(response) };
}

async function me(jar: string) {
  const response = await route(new Request("http://local/api/auth/me", { headers: { cookie: jar } }));
  return ((await response.json()) as { user: { unlocked: boolean } | null }).user;
}

async function startCheckout(jar: string) {
  const response = await route(new Request("http://local/api/payments/paynow/initiate", { method: "POST", headers: { cookie: jar }, body: "{}" }));
  expect(response.status).toBe(200);
  return (await response.json()) as { reference: string; amount: string; redirectUrl: string };
}

function webhook(fields: Record<string, string>, tamper = false) {
  let body = signed(fields);
  if (tamper) body = body.replace(/amount=[^&]+/, "amount=0.01");
  return route(new Request("http://local/api/payments/paynow/webhook", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body }));
}

beforeEach(() => {
  process.env.PAYNOW_INTEGRATION_ID = "1234";
  process.env.PAYNOW_INTEGRATION_KEY = KEY;
  initiateBodies = [];
  pollReply = {};
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.includes("initiatetransaction")) {
      initiateBodies.push(String(init?.body ?? ""));
      return new Response(signed({ status: "Ok", browserurl: "https://www.paynow.co.zw/Payment/ConfirmPayment/1", pollurl: POLL }));
    }
    if (url.startsWith(POLL)) return new Response(signed(pollReply));
    return new Response("{}", { status: 404 });
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.ADMIN_EMAILS;
});

describe("PayNow checkout", () => {
  test("charges the USD price, verifies PayNow's reply, and unlocks only after a confirmed Paid", async () => {
    const { email, jar } = await signup();
    const checkout = await startCheckout(jar);
    expect(checkout.amount).toBe("13.50");
    expect(checkout.redirectUrl).toContain("paynow.co.zw");
    const sent = new URLSearchParams(initiateBodies[0]);
    expect(sent.get("amount")).toBe("13.50");
    expect(sent.get("returnurl")).toContain(`ref=${checkout.reference}`);

    // A forged message is refused.
    pollReply = { reference: checkout.reference, amount: "13.50", paynowreference: "999", pollurl: POLL, status: "Paid" };
    expect((await webhook(pollReply, true)).status).toBe(403);
    expect((await me(jar))?.unlocked).toBe(false);

    // Genuine message, confirmed by polling PayNow.
    const ok = await webhook(pollReply);
    expect(ok.status).toBe(200);
    expect((await me(jar))?.unlocked).toBe(true);
    expect(email).toContain("@");
  });

  test("ignores unknown references and wrong amounts", async () => {
    const unknown = await webhook({ reference: "CVGP-1-NOPE", amount: "13.50", status: "Paid", pollurl: POLL });
    expect(unknown.status).toBe(200);
    expect(((await unknown.json()) as { ignored?: string }).ignored).toBe("unknown_reference");

    const { jar } = await signup("Omar Test");
    const checkout = await startCheckout(jar);
    pollReply = { reference: checkout.reference, amount: "0.50", status: "Paid", pollurl: POLL };
    await webhook(pollReply);
    expect((await me(jar))?.unlocked).toBe(false);
  });

  test("the return page confirms the payment even if the webhook never arrives", async () => {
    const { jar } = await signup("Sara Test");
    const checkout = await startCheckout(jar);
    pollReply = { reference: checkout.reference, amount: "13.50", status: "Awaiting Delivery", pollurl: POLL };
    const response = await route(new Request(`http://local/api/payments/paynow/status?ref=${checkout.reference}`, { headers: { cookie: jar } }));
    expect(((await response.json()) as { unlocked: boolean }).unlocked).toBe(true);
    expect((await me(jar))?.unlocked).toBe(true);
  });

  test("a refund removes Lifetime Access", async () => {
    const { jar } = await signup("Ravi Test");
    const checkout = await startCheckout(jar);
    pollReply = { reference: checkout.reference, amount: "13.50", status: "Paid", pollurl: POLL };
    await webhook(pollReply);
    expect((await me(jar))?.unlocked).toBe(true);
    pollReply = { ...pollReply, status: "Refunded" };
    await webhook(pollReply);
    expect((await me(jar))?.unlocked).toBe(false);
  });
});

describe("tool switches and admin", () => {
  test("mock interview stays paid by default", async () => {
    const anonymous = await route(new Request("http://local/api/mock-interview", { method: "POST", body: "{}" }));
    expect(anonymous.status).toBe(401);
    const { jar } = await signup("Mina Test");
    const unpaid = await route(new Request("http://local/api/mock-interview", { method: "POST", headers: { cookie: jar }, body: "{}" }));
    expect(unpaid.status).toBe(402);
  });

  test("admin needs an allowed account and the PIN, forces a strong new PIN, then controls tools", async () => {
    const { email, jar } = await signup("Admin Test");
    const login = (pin: string, cookie = jar) => route(new Request("http://local/api/admin/login", { method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify({ pin }) }));

    expect((await login("0000")).status).toBe(503); // no ADMIN_EMAILS yet
    process.env.ADMIN_EMAILS = email;
    const stranger = await signup("Not Admin");
    expect((await login("0000", stranger.jar)).status).toBe(403);
    expect((await login("1111")).status).toBe(401);

    const first = await login("0000");
    expect(first.status).toBe(200);
    expect(((await first.json()) as { mustChangePin: boolean }).mustChangePin).toBe(true);
    let adminJar = cookies(first, jar);

    const blocked = await route(new Request("http://local/api/admin/overview", { headers: { cookie: adminJar } }));
    expect(blocked.status).toBe(403);

    const weak = await route(new Request("http://local/api/admin/pin", { method: "POST", headers: { cookie: adminJar, "content-type": "application/json" }, body: JSON.stringify({ currentPin: "0000", newPin: "123456" }) }));
    expect(weak.status).toBe(400);
    const strong = await route(new Request("http://local/api/admin/pin", { method: "POST", headers: { cookie: adminJar, "content-type": "application/json" }, body: JSON.stringify({ currentPin: "0000", newPin: "804613" }) }));
    expect(strong.status).toBe(200);
    adminJar = cookies(strong, adminJar);

    expect((await login("0000")).status).toBe(401); // default PIN no longer works

    const save = await route(new Request("http://local/api/admin/settings", {
      method: "PUT",
      headers: { cookie: adminJar, "content-type": "application/json" },
      body: JSON.stringify({ priceUsd: "14", priceLabel: "49 AED", tools: { cover_letter: "paid" } }),
    }));
    expect(save.status).toBe(200);
    const settings = (await (await route(new Request("http://local/api/settings"))).json()) as { priceUsd: string; tools: Record<string, string> };
    expect(settings.priceUsd).toBe("14.00");
    expect(settings.tools.cover_letter).toBe("paid");
    const gated = await route(new Request("http://local/api/cv/cover-letter", { method: "POST", body: "{}" }));
    expect(gated.status).toBe(401);
  });

  test("correct PINs never lock admin; five wrong ones do", async () => {
    const { email, jar } = await signup("Pin Test");
    process.env.ADMIN_EMAILS = email;
    const login = (pin: string, cookie = jar) => route(new Request("http://local/api/admin/login", { method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify({ pin }) }));
    // The admin test above already changed the PIN to 804613 in this module.
    expect((await login("804613")).status).toBe(200);
    for (let i = 0; i < 8; i += 1) expect((await login("804613")).status).toBe(200);
    for (let i = 0; i < 5; i += 1) expect((await login("999999")).status).toBe(401);
    expect((await login("804613")).status).toBe(429);
  });

  test("strong PIN rules", () => {
    expect(pinProblem("0000")).not.toBeNull();
    expect(pinProblem("111111")).not.toBeNull();
    expect(pinProblem("654321")).not.toBeNull();
    expect(pinProblem("804613")).toBeNull();
  });
});

describe("hardening", () => {
  test("a deployed site refuses to run without AUTH_SECRET", async () => {
    process.env.VERCEL = "1";
    const response = await route(new Request("http://local/api/auth/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "No Secret", email: `ns.${Date.now()}@example.com`, password: "harbor-4949" }),
    }));
    delete process.env.VERCEL;
    expect(response.status).toBe(500);
  });

  test("the alert cron needs CRON_SECRET", async () => {
    const response = await route(new Request("http://local/api/cron/job-alerts"));
    expect(response.status).toBe(503);
  });

  test("WhatsApp template text has no line breaks", () => {
    const text = templateText([{ title: "Nurse\nDubai", url: "https://a.test" }, { title: "Chef", url: "https://b.test" }]);
    expect(text).not.toMatch(/[\n\t]/);
    expect(text).toContain(" | ");
  });
});
