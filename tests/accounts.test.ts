import { describe, expect, test } from "vitest";
import { route } from "../server/router";
import { isIndividualUaePosting } from "../server/jobs";
import { quoteBenchmarks, salarySectors } from "../src/lib/salary-benchmarks";
import { savedCvRecord } from "../src/lib/library";
import { blankCv } from "../src/lib/builder-model";
import { suggestSector } from "../src/lib/options";
import { emergencyLines, emiratesGuide, taxiLines, visaPathways } from "../src/lib/uae-guide";
import { supportInbox } from "../server/support";

function cookies(response: Response) {
  return response.headers.getSetCookie().map((cookie) => cookie.split(";")[0]).join("; ");
}

describe("accounts, support, salaries, and job filters", () => {
  test("signup, session, unlock, and login", async () => {
    const email = `noura.${Date.now()}@example.com`;
    const signup = await route(new Request("http://local/api/auth/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Noura Al Hashimi", email, password: "harbor-49" }),
    }));
    expect(signup.status).toBe(201);
    const jar = cookies(signup);
    expect(jar).toContain("cvgulf_session=");
    const me = await route(new Request("http://local/api/auth/me", { headers: { cookie: jar } }));
    const session = (await me.json()) as { user: { email: string; unlocked: boolean } };
    expect(session.user.email).toBe(email);
    expect(session.user.unlocked).toBe(false);
    const unlock = await route(new Request("http://local/api/auth/unlock", { method: "POST", headers: { cookie: jar, "content-type": "application/json" }, body: "{}" }));
    expect(unlock.status).toBe(402);
    const paynowInit = await route(new Request("http://local/api/payments/paynow/initiate", { method: "POST", headers: { cookie: jar, "content-type": "application/json" }, body: "{}" }));
    expect(paynowInit.status).toBe(503);
    const bad = await route(new Request("http://local/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password: "wrong-password" }),
    }));
    expect(bad.status).toBe(401);
    const login = await route(new Request("http://local/api/auth/login", {
      method: "POST",
      headers: { cookie: jar, "content-type": "application/json" },
      body: JSON.stringify({ email, password: "harbor-49" }),
    }));
    expect(login.status).toBe(200);
  });

  test("support validates and confirms", async () => {
    const bad = await route(new Request("http://local/api/support", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "A", email: "nope", topic: "payments", message: "short" }),
    }));
    expect(bad.status).toBe(400);
    const ok = await route(new Request("http://local/api/support", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Noura Al Hashimi", email: "noura@example.com", topic: "payments", message: "I need help with the 49 AED lifetime access on my account." }),
    }));
    expect(ok.status).toBe(200);
    const body = (await ok.json()) as { received: boolean; reference: string };
    expect(body.received).toBe(true);
    expect(body.reference.startsWith("CG-")).toBe(true);
    expect(supportInbox().some((ticket) => ticket.reference === body.reference)).toBe(true);
  });

  test("salary benchmarks render for a Dubai finance role", async () => {
    const response = await route(new Request("http://local/api/cv/benchmarks?sector=finance&role=Finance%20Manager&emirate=Dubai&experience=senior"));
    expect(response.status).toBe(200);
    const body = (await response.json()) as { year: number; focus: { title: string; low: number; high: number }; roles: unknown[] };
    expect(body.year).toBe(2026);
    expect(body.focus.title).toBe("Finance Manager");
    expect(body.focus.low).toBeGreaterThan(20000);
    expect(body.focus.high).toBeGreaterThan(body.focus.low);
    expect(body.roles.length).toBeGreaterThan(2);
  });

  test("job search keeps UAE vacancy pages and drops US or directory results", () => {
    expect(isIndividualUaePosting({ url: "https://www.bayt.com/en/uae/jobs/finance-manager-48291/", title: "Finance Manager", snippet: "Dubai" })).toBe(true);
    expect(isIndividualUaePosting({ url: "https://ae.indeed.com/viewjob?jk=abc123", title: "Civil Engineer", snippet: "Abu Dhabi" })).toBe(true);
    expect(isIndividualUaePosting({ url: "https://www.linkedin.com/jobs/view/391122", title: "Product Manager", snippet: "Dubai, United Arab Emirates" })).toBe(true);
    expect(isIndividualUaePosting({ url: "https://www.linkedin.com/jobs/view/391122", title: "Product Manager", snippet: "New York, United States" })).toBe(false);
    expect(isIndividualUaePosting({ url: "https://www.linkedin.com/jobs/search?keywords=finance", title: "Finance jobs", snippet: "Dubai" })).toBe(false);
    expect(isIndividualUaePosting({ url: "https://ae.indeed.com/jobs?q=nurse", title: "Nurse jobs", snippet: "UAE" })).toBe(false);
    expect(isIndividualUaePosting({ url: "https://www.gulftalent.com/jobs/title/finance-manager", title: "Finance jobs", snippet: "Dubai" })).toBe(false);
    expect(isIndividualUaePosting({ url: "https://www.gulftalent.com/uae/jobs/title/finance-manager-88211", title: "Finance Manager", snippet: "Dubai" })).toBe(true);
    expect(isIndividualUaePosting({ url: "https://www.naukrigulf.com/accountant-jobs-in-uae", title: "Accountant jobs", snippet: "UAE" })).toBe(false);
    expect(isIndividualUaePosting({ url: "https://www.naukrigulf.com/accountant-jobs-in-dubai-jid-4412", title: "Accountant", snippet: "Dubai" })).toBe(true);
    expect(isIndividualUaePosting({ url: "https://www.bayt.com/en/uae/jobs/nurse-101/", title: "101 Vacancies", snippet: "Dubai" })).toBe(false);
    expect(isIndividualUaePosting({ url: "https://ug.linkedin.com/jobs/view/123", title: "Accountant", snippet: "Dubai" })).toBe(false);
    expect(isIndividualUaePosting({ url: "https://uk.linkedin.com/jobs/view/123", title: "Teacher", snippet: "London" })).toBe(false);
    expect(isIndividualUaePosting({ url: "https://ae.linkedin.com/jobs/view/8821", title: "English Teacher", snippet: "Dubai, UAE" })).toBe(true);
    expect(isIndividualUaePosting({ url: "https://www.glassdoor.ae/job-listing/cashier-dubai-JV.htm", title: "Cashier", snippet: "Dubai" })).toBe(true);
    expect(isIndividualUaePosting({ url: "https://www.glassdoor.com/Job/dubai-jobs-SRCH_IL.0,5.htm", title: "Jobs", snippet: "Dubai" })).toBe(false);
    expect(isIndividualUaePosting({ url: "https://dubai.dubizzle.com/jobs/car-washer-44921", title: "Car Washer", snippet: "Dubai" })).toBe(true);
    expect(isIndividualUaePosting({ url: "https://www.indeed.com/viewjob?jk=abc", title: "Nurse", snippet: "Mumbai, India" })).toBe(false);
  });

  test("salary guide covers 25 sectors, freshers, and the relocation guide", () => {
    expect(salarySectors).toHaveLength(25);
    expect(new Set(salarySectors.map((sector) => sector.id)).size).toBe(25);
    expect(salarySectors.every((sector) => sector.roles.length >= 4)).toBe(true);
    expect(suggestSector("English Teacher")?.id).toBe("education");
    const maid = quoteBenchmarks({ sector: "domestic", role: "Housemaid", experience: "fresher" });
    expect(maid.focus.low).toBeGreaterThanOrEqual(1500);
    expect(maid.focus.high).toBeLessThanOrEqual(2800);
    expect(emiratesGuide).toHaveLength(7);
    expect(taxiLines).toHaveLength(7);
    expect(visaPathways.some((item) => item.name.includes("Golden Visa"))).toBe(true);
    expect(emergencyLines.some((line) => line.number === "999")).toBe(true);
    const record = savedCvRecord("Noura@Example.com", { ...blankCv(), fullName: "Noura", template: "creative", cvLanguage: "ar" }, "DIFC application");
    expect(record.email).toBe("noura@example.com");
    expect(record.template).toBe("creative");
    expect(record.language).toBe("ar");
    expect(record.title).toBe("DIFC application");
  });
});
