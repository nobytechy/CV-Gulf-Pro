import { z } from "zod";
import { grokJson, extractJsonText } from "./grok.js";
import { json, post } from "./http.js";
import { platformStatus } from "./status.js";

const SearchInput = z.object({
  role: z.string().trim().min(1).max(4000),
  description: z.string().max(8000).default(""),
  emirate: z.string().max(80).default("United Arab Emirates"),
  limit: z.number().int().min(1).max(10).default(8),
});

export type LiveJob = {
  title: string;
  company: string;
  emirate: string;
  salary: string;
  workMode: string;
  url: string;
  source: string;
  snippet: string;
  requirements: string;
  score: number | null;
  why: string;
  missing: string[];
  posted?: string;
};

export type JobSearchResponse = {
  firecrawlConfigured: boolean;
  mode: "setup" | "live";
  aiConfigured: boolean;
  jobs: LiveJob[];
  notice: string;
  cached?: boolean;
};

// Multi-layer caching: in-memory TTL LRU (2 hours) + Upstash Redis (4 hours) + in-flight coalescing
const MEMORY_TTL_MS = 2 * 60 * 60 * 1000;
const REDIS_TTL_SECONDS = 4 * 60 * 60;
const MAX_MEMORY_ENTRIES = 500;
const memoryCache = new Map<string, { expiresAt: number; value: JobSearchResponse }>();
const inFlight = new Map<string, Promise<JobSearchResponse>>();

async function redisCommand(command: (string | number)[]) {
  const url = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as { result?: unknown };
    return payload.result ?? null;
  } catch {
    return null;
  }
}

function cacheKey(phrase: string, emirate: string, limit: number) {
  const normPhrase = phrase.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, " ").trim().slice(0, 100);
  const normEmirate = emirate.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() || "uae";
  return `cvgulf:jobs:v3:${normEmirate}:${limit}:${normPhrase}`;
}

function getMemoryCache(key: string): JobSearchResponse | null {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    memoryCache.delete(key);
    return null;
  }
  // Refresh LRU order
  memoryCache.delete(key);
  memoryCache.set(key, entry);
  return entry.value;
}

function setMemoryCache(key: string, value: JobSearchResponse) {
  if (memoryCache.size >= MAX_MEMORY_ENTRIES) {
    const oldest = memoryCache.keys().next().value;
    if (oldest) memoryCache.delete(oldest);
  }
  memoryCache.set(key, { expiresAt: Date.now() + MEMORY_TTL_MS, value });
}

const uaeMention = /dubai|abu dhabi|sharjah|ajman|ras al khaimah|fujairah|umm al quwain|al ain|difc|adgm|jafza|dmcc|united arab emirates|\buae\b/i;
const foreignLocation = /\buganda\b|\bindia\b|\bunited states\b|\busa\b|\bu\.s\.\b|\bunited kingdom\b|\bcanada\b|\bnigeria\b|\bkenya\b|\bsouth africa\b|\bpakistan\b|\bphilippines\b|\baustralia\b|\bgermany\b|\bfrance\b|\bkampala\b|\blagos\b|\bnairobi\b|\bmumbai\b|\blondon\b|\bnew york\b/i;
const directoryNoise = /linkedin\.com\/jobs\/search|indeed\.com\/jobs\?|\/jobs\/search|\/job-search|[?&]q=|naukrigulf\.com\/search|glassdoor\.[a-z.]+\/Job\/.+SRCH/i;
const listicleTitle = /\bjobs?\s+in\b|^\s*\d[\d,]*\+?\s|\bvacancies\b|\bjob openings\b|\bjobs?\s*[-–|]\s*\d|\b\d[\d,]*\+?\s+(?:\w+\s+){0,4}jobs\b/i;
const bulkVacancies = /\b\d{2,}\s+vacancies\b|101 vacancies/i;

function hostOfUrl(url: string) {
  return new URL(url).hostname.replace(/^www\./, "");
}

/** Keep individual UAE vacancy pages and drop other countries, directories, and category lists. */
export function isIndividualUaePosting(job: { url: string; title: string; snippet?: string }) {
  const url = job.url.trim();
  const title = job.title ?? "";
  const snippet = job.snippet ?? "";
  const blob = `${url} ${title} ${snippet}`;
  if (bulkVacancies.test(blob)) return false;
  if (directoryNoise.test(url)) return false;
  if (listicleTitle.test(title.trim())) return false;
  if (/naukrigulf\.com\/.+-jobs(?:-in-[^/]*)?\/?$/i.test(url) && !/jid-\d+/i.test(url)) return false;
  if (/-jobs-in-uae\/?$/i.test(url) && !/jid-\d+/i.test(url)) return false;
  if (foreignLocation.test(title)) return false;
  if (foreignLocation.test(blob) && !uaeMention.test(blob)) return false;
  if (!uaeMention.test(blob)) return false;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  const host = hostOfUrl(url);
  const path = `${parsed.pathname}${parsed.search}`;
  if (/\/jobs\/title\/[^/?#]+\/?$/i.test(parsed.pathname) && !/-\d{3,}/.test(parsed.pathname)) return false;
  if (host.endsWith("linkedin.com")) {
    const allowed = host === "linkedin.com" || host === "ae.linkedin.com";
    return allowed && /\/jobs\/view\/\d+/.test(path);
  }
  if (host === "bayt.com") return /\/(?:en|ar)\/uae\/jobs\/.+-\d+\/?$/.test(parsed.pathname);
  if (host === "gulftalent.com") return /\/(?:uae\/jobs|jobs\/title)\/.+-\d{3,}/.test(parsed.pathname);
  if (host === "naukrigulf.com") return /jid-\d+/i.test(path);
  if (host.endsWith("indeed.com")) return host === "ae.indeed.com" && /\/viewjob/.test(path);
  if (host.endsWith("dubizzle.com")) return /^(uae|dubai|abudhabi|sharjah)\.dubizzle\.com$/.test(host) && /\/jobs\/.+-\d{3,}/.test(parsed.pathname);
  if (host === "glassdoor.com" || host === "glassdoor.ae") return /job-listing|\/partner\/jobListing/i.test(path);
  if (host === "dubaicareers.ae") return /\/(?:job|vacancy)\/|\d{4,}/.test(parsed.pathname);
  return false;
}

const placeNames = ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Ras Al Khaimah", "Fujairah", "Umm Al Quwain"];

function emirateFromLocation(location: string): string {
  const norm = location.toLowerCase().replace(/-/g, " ");
  return (
    placeNames.find((place) => norm.includes(place.toLowerCase())) ??
    (/al ain/i.test(norm) ? "Abu Dhabi" : /al marjan/i.test(norm) ? "Ras Al Khaimah" : "United Arab Emirates")
  );
}

function extractSalary(blob: string): string {
  const patterns = [
    /(?:AED|DHS|Dirhams?)\s?[\d,]+(?:\.\d+)?[kK]?(?:\s?(?:-|–|to)\s?(?:AED|DHS)?\s?[\d,]+(?:\.\d+)?[kK]?)?(?:\s?(?:\/|per)\s?(?:month|mo|yr|year))?/i,
    /[\d,]+(?:[kK])?\s?(?:-|–|to)\s?[\d,]+(?:[kK])?\s?(?:AED|DHS)/i,
    /[\d,]{4,}\s?(?:AED|DHS)/i,
  ];
  for (const re of patterns) {
    const match = blob.match(re)?.[0]?.trim();
    if (match) return match.replace(/\s+/g, " ");
  }
  return "";
}

function cleanBoardSuffix(text: string): string {
  return text
    .replace(/\s*[|\-–—]\s*(?:LinkedIn|Bayt\.com|Bayt|GulfTalent|Naukrigulf|Indeed\.com|Indeed|Glassdoor|Dubizzle|Dubai Careers).*$/i, "")
    .trim();
}

export function readPosting(item: { url: string; title: string; snippet: string }): LiveJob {
  const rawTitle = cleanPostingTitle(cleanBoardSuffix(decodeEntities(item.title)));
  item = { ...item, snippet: decodeEntities(item.snippet) };
  const blob = `${rawTitle} ${item.snippet}`;
  const emirate =
    placeNames.find((place) => blob.toLowerCase().includes(place.toLowerCase())) ??
    (uaeMention.test(blob) ? "United Arab Emirates" : "");
  const salary = extractSalary(blob);
  const workMode = /hybrid/i.test(blob)
    ? "Hybrid"
    : /remote/i.test(blob)
      ? "Remote"
      : /on-?site/i.test(blob)
        ? "On-site"
        : "";

  let title = rawTitle;
  let company = "";

  // Handle LinkedIn pattern: "Company hiring Role in Dubai, UAE"
  const hiringMatch = rawTitle.match(/^(.+?)\s+hiring\s+(.+?)(?:\s+in\s+(?:Dubai|Abu Dhabi|Sharjah|Ajman|UAE|United Arab Emirates).*)?$/i);

  // LinkedIn (Arabic UI) pattern: "تقوم شركة X بالتوظيف لوظيفة Y في دبي"
  const arabicHiring = rawTitle.match(/شركة\s+(.+?)\s+بالتوظيف\s+لوظيفة\s+(.+?)(?:\s+في\s+.+)?$/);
  // "Role at Company"
  const atMatch = rawTitle.match(/^(.{3,}?)\s+at\s+([^|]+?)(?:\s+in\s+.+)?$/i);
  if (arabicHiring) {
    company = arabicHiring[1]!.trim();
    title = arabicHiring[2]!.trim();
  } else if (hiringMatch) {
    company = hiringMatch[1]!.trim();
    title = hiringMatch[2]!.trim();
  } else if (atMatch && !/\b(based|looking)\b/i.test(atMatch[2]!)) {
    title = atMatch[1]!.trim();
    company = atMatch[2]!.trim();
  } else if (!hiringMatch) {
    const indeedCompany = item.snippet.match(/viewjob|indeed/i) || /indeed\.com/.test(item.url)
      ? item.snippet.match(/^[^.\n]{2,160}?\.([^.\n]{2,80}?)\.\s/)
      : null;
    if (indeedCompany && !/full[- ]time|part[- ]time|contract|remote|hybrid/i.test(indeedCompany[1]!)) {
      company = indeedCompany[1]!.trim();
    }
  }
  if (!company) {
    const hiringLine = item.snippet.match(/^\s*([A-Z][\w&.,'’\- ]{2,60}?)\s+(?:is hiring|is looking for|is seeking|seeks)\b/);
    if (hiringLine) company = hiringLine[1]!.trim();
  }

  if (company && title !== rawTitle) {
    // already split above
  } else if (hiringMatch) {
    company = hiringMatch[1]!.trim();
    title = hiringMatch[2]!.trim();
  } else {
    const parts = rawTitle.split(/\s+(?:at|@|\||—|–|-)\s+/);
    title = parts[0]?.trim() || rawTitle;
    if (parts.length > 1) {
      const candidate = parts[1]!.trim();
      if (
        !company &&
        !/^(?:Dubai|Abu Dhabi|Sharjah|Ajman|UAE|United Arab Emirates|Jobs?)$/i.test(candidate) &&
        looksLikeCompany(candidate, title)
      ) {
        company = candidate;
      }
    }
  }

  company = cleanCompany(company);
  title = title.replace(/\s*\.{3}$|\s*…$/, "").trim() || rawTitle;

  return {
    title,
    company,
    emirate,
    salary,
    workMode,
    url: item.url,
    source: hostOf(item.url),
    snippet: item.snippet.slice(0, 280),
    requirements: item.snippet.replace(/\s+/g, " ").trim().slice(0, 220),
    score: null,
    why: "",
    missing: [],
  };
}


function decodeEntities(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/[\u200e\u200f\u061c]/g, "");
}

function cleanPostingTitle(title: string): string {
  return title
    .replace(/\s*[|\-–—]\s*Indeed(?:\.com)?\s*$/i, "")
    .replace(/\s*[|\-–—]\s*(?:Dubai|Abu Dhabi|Sharjah)(?:,\s*[^|\-–—]+)?\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

const techTokens = /\b(?:react|native|node|java|kotlin|python|angular|typescript|javascript|aws|azure|\.net|c\+\+|c#|php|sql|golang|go|flutter|ios|android|vue|devops|sap|oracle|full[- ]?stack|frontend|backend|front-end|back-end)\b/i;

/** A dash-separated suffix is only a company if it does not look like a tech stack, contract note or location. */
function looksLikeCompany(candidate: string, title: string): boolean {
  if (!candidate || candidate.length > 70) return false;
  if (/^\(.*\)$/.test(candidate)) return false;
  if (techTokens.test(candidate) && !/\b(?:llc|l\.l\.c|group|company|ltd|inc|bank|hospital|school|university|hotel)\b/i.test(candidate)) return false;
  if (/\b(?:contract|temporary|remote|hybrid|urgent|hiring|immediate|male|female|years?|yrs)\b/i.test(candidate)) return false;
  if (candidate.toLowerCase() === title.toLowerCase()) return false;
  return true;
}

function cleanCompany(company: string): string {
  const c = company.split(/\s+\|\s+/)[0]!.replace(/\s+/g, " ").replace(/^[\s\-–—|]+|[\s\-–—|.,]+$/g, "").trim();
  if (!c) return "";
  if (/^(?:confidential|confidencial|confidential jobs|company confidential|undisclosed)$/i.test(c)) return "Confidential employer";
  if (/^(?:indeed|linkedin|bayt|naukrigulf|gulftalent|glassdoor|dubizzle)$/i.test(c)) return "";
  return c;
}

function searchPhrase(role: string, description: string) {
  const source = (description.trim() || role).replace(/\s+/g, " ").trim();
  return (source.split(/[.\n]/)[0] ?? source).slice(0, 120);
}

const searchJobsPost = post(SearchInput, async (data) =>
  searchLiveJobs(data.role, data.emirate, data.limit, data.description),
);

export async function searchJobsRoute(request: Request): Promise<Response> {
  if (request.method === "GET") {
    const params = new URL(request.url).searchParams;
    const parsed = SearchInput.safeParse({
      role: params.get("role") ?? "",
      description: params.get("description") ?? "",
      emirate: params.get("emirate") ?? "United Arab Emirates",
      limit: params.get("limit") ? Number(params.get("limit")) : 8,
    });
    if (!parsed.success) {
      return json({ error: "Provide a role to search.", code: "invalid" }, 400);
    }
    const result = await searchLiveJobs(
      parsed.data.role,
      parsed.data.emirate,
      parsed.data.limit,
      parsed.data.description,
    );
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": result.jobs.length > 0 ? "public, s-maxage=900, stale-while-revalidate=1800" : "no-store",
      },
    });
  }
  return searchJobsPost(request);
}

const MatchInput = SearchInput.extend({
  summary: z.string().max(4000).default(""),
  skills: z.string().max(2000).default(""),
  headline: z.string().max(200).default(""),
  language: z.enum(["en", "ar"]).default("en"),
});

export const matchJobsRoute = post(MatchInput, async (data) => {
  const found = await searchLiveJobs(data.role, data.emirate, data.limit, data.description);
  if (!found.firecrawlConfigured || found.jobs.length === 0 || !platformStatus().aiConfigured) return found;
  try {
    const text = await grokJson(
      `You rank real UAE job listings against a CV. Return ONLY JSON {"jobs":[{"url":string,"score":number,"why":string,"missing":string[]}]}. Use only the URLs provided. Scores are 0-100. Do not invent listings. Write why and missing in ${data.language === "ar" ? "Arabic" : "English"}.`,
      JSON.stringify({
        candidate: { headline: data.headline, summary: data.summary, skills: data.skills, role: data.role },
        jobs: found.jobs.map((job) => ({ url: job.url, title: job.title, snippet: job.snippet })),
      }),
      1400,
      0.2,
      { fast: true },
    );
    const cleaned = extractJsonText(text);
    const ranked = z
      .object({
        jobs: z.array(
          z.object({
            url: z.string(),
            score: z.number().min(0).max(100),
            why: z.string().default(""),
            missing: z.array(z.string()).default([]),
          }),
        ),
      })
      .parse(JSON.parse(cleaned));
    const byUrl = new Map(ranked.jobs.map((job) => [job.url, job]));
    return {
      ...found,
      jobs: found.jobs.map((job) => {
        const note = byUrl.get(job.url);
        return note
          ? { ...job, score: Math.round(note.score), why: note.why, missing: note.missing.slice(0, 6) }
          : job;
      }),
    };
  } catch {
    console.error("Job match ranking failed");
    return found;
  }
});


// ---------------------------------------------------------------------------
// Primary source: public LinkedIn UAE job listing cards (structured title,
// company, location and posting date). No search credits are used.
// ---------------------------------------------------------------------------

const LINKEDIN_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

function stripTags(html: string): string {
  return decodeEntities(html.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

export function parseLinkedInCards(html: string): LiveJob[] {
  const jobs: LiveJob[] = [];
  const cards = html.split(/data-entity-urn="urn:li:jobPosting:/).slice(1);
  for (const card of cards) {
    const id = card.split('"')[0]?.trim();
    if (!id || !/^\d+$/.test(id)) continue;
    const title = stripTags(card.match(/base-search-card__title">([\s\S]*?)<\/h3>/)?.[1] ?? "");
    const subtitle = card.match(/base-search-card__subtitle">([\s\S]*?)<\/h4>/)?.[1] ?? "";
    const company = cleanCompany(stripTags(subtitle));
    const location = stripTags(card.match(/job-search-card__location">([\s\S]*?)<\/span>/)?.[1] ?? "");
    const salary = stripTags(card.match(/job-search-card__salary-info">([\s\S]*?)<\/span>/)?.[1] ?? "");
    const posted = card.match(/datetime="(\d{4}-\d{2}-\d{2})"/)?.[1] ?? "";
    if (!title) continue;
    if (location && !uaeMention.test(location)) continue;
    const emirate = emirateFromLocation(location);
    const postedLabel = posted
      ? new Date(posted + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
      : "";
    const snippet = [company, location, postedLabel ? "Posted " + postedLabel : ""].filter(Boolean).join(" · ");
    jobs.push({
      title: title.replace(/\s+/g, " ").trim(),
      company,
      emirate,
      salary: extractSalary(salary),
      workMode: "",
      url: "https://www.linkedin.com/jobs/view/" + id + "/",
      source: "linkedin.com",
      snippet,
      requirements: snippet,
      score: null,
      why: "",
      missing: [],
      posted,
    });
  }
  return jobs;
}

async function fetchLinkedInJobs(phrase: string, emirate: string, start = 0): Promise<{ jobs: LiveJob[]; limited: boolean }> {
  const location = /united arab emirates|^uae$/i.test(emirate.trim()) || !emirate.trim() ? "United Arab Emirates" : emirate.trim() + ", United Arab Emirates";
  const url = "https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?keywords=" + encodeURIComponent(phrase) + "&location=" + encodeURIComponent(location) + "&start=" + start;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": LINKEDIN_UA, "Accept-Language": "en-US,en;q=0.9", Accept: "text/html" },
        signal: AbortSignal.timeout(9000),
      });
      if (response.status === 429) {
        if (attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, attempt === 0 ? 700 : 1600));
          continue;
        }
        return { jobs: [], limited: true };
      }
      if (!response.ok) return { jobs: [], limited: false };
      return { jobs: parseLinkedInCards(await response.text()), limited: false };
    } catch {
      if (attempt === 0) continue;
      return { jobs: [], limited: false };
    }
  }
  return { jobs: [], limited: true };
}

/** Resolve search-engine redirect links (google.com/goto?url=...) to the real job page. */
async function resolveRedirect(url: string): Promise<string> {
  try {
    const parsed = new URL(url);
    if (!/(^|\.)google\.[a-z.]+$/.test(parsed.hostname) || !/^\/(goto|url)/.test(parsed.pathname)) return url;
    const response = await fetch(url, {
      method: "GET",
      redirect: "manual",
      headers: { "User-Agent": LINKEDIN_UA },
      signal: AbortSignal.timeout(5000),
    });
    const location = response.headers.get("location");
    if (location && /^https?:\/\//.test(location)) return location;
    return url;
  } catch {
    return url;
  }
}

async function resolveRows(rows: RawRow[]): Promise<RawRow[]> {
  return Promise.all(
    rows.map(async (row) => (row.url && /google\.[a-z.]+\/(goto|url)/.test(row.url) ? { ...row, url: await resolveRedirect(row.url) } : row)),
  );
}

const roleSynonyms: Record<string, string[]> = {
  nurse: ["nurs"],
  engineer: ["engineer", "developer", "engineering"],
  developer: ["develop", "engineer", "programmer"],
  teacher: ["teach", "educator", "instructor", "faculty"],
  accountant: ["account"],
  manager: ["manager", "management", "head", "lead"],
  driver: ["driver", "chauffeur", "rider"],
  sales: ["sales", "business development"],
};

function relevanceTokens(phrase: string): string[] {
  const stop = new Set(["jobs", "job", "uae", "dubai", "the", "and", "for", "with", "senior", "junior", "in", "of", "a"]);
  return phrase
    .toLowerCase()
    .replace(/[^a-z0-9+#\u0600-\u06ff ]+/g, " ")
    .split(/\s+/)
    .filter((token) => token.length >= 3 && !stop.has(token));
}

function stem(token: string): string {
  return token.replace(/(ers|er|ing|s)$/i, "");
}

/** Keep listings whose title matches the searched role; relax only if too few remain. */
export function filterRelevantJobs(jobs: LiveJob[], phrase: string): LiveJob[] {
  const tokens = relevanceTokens(phrase);
  if (tokens.length === 0) return jobs;
  const scored = jobs.map((job) => {
    const title = job.title.toLowerCase();
    let hits = 0;
    for (const token of tokens) {
      const options = roleSynonyms[token] ?? [token, stem(token)];
      if (options.some((option) => option.length >= 3 && title.includes(option))) hits += 1;
    }
    return { job, hits, ratio: hits / tokens.length };
  });
  const strong = scored.filter((item) => item.ratio >= 0.5).map((item) => item.job);
  if (strong.length >= 3) return strong;
  const weak = scored.filter((item) => item.hits > 0).map((item) => item.job);
  return weak.length >= strong.length ? weak : strong;
}


const alternateQueries: { when: RegExp; query: string; match: RegExp }[] = [
  { when: /house\s?maid|domestic|\bmaid\b/i, query: "Domestic Helper", match: /maid|domestic|housekeep|nanny|household/i },
  { when: /nanny|babysit/i, query: "Nanny Housemaid", match: /nanny|babysit|childcare|maid/i },
  { when: /clean/i, query: "Cleaner Housekeeping", match: /clean|housekeep/i },
  { when: /delivery|rider|courier/i, query: "Delivery Rider", match: /deliver|rider|courier|driver/i },
  { when: /fresh|graduate|trainee|intern/i, query: "Graduate Trainee", match: /graduate|trainee|intern|junior|entry/i },
  { when: /sales/i, query: "Sales Executive", match: /sales|business development/i },
];

function alternatePhrase(phrase: string) {
  return alternateQueries.find((item) => item.when.test(phrase)) ?? null;
}

function jobDedupeKey(job: LiveJob): string {
  const id = job.url.match(/\/jobs\/view\/(?:[^/?]*?-)?(\d{6,})/)?.[1] ?? job.url.match(/[?&]jk=([a-z0-9]+)/i)?.[1];
  return id ? "id:" + id : job.url.replace(/[?#].*$/, "").toLowerCase();
}

function mergeJobs(primary: LiveJob[], secondary: LiveJob[], targetCount: number): LiveJob[] {
  const seenUrl = new Set<string>();
  const seenTitle = new Set<string>();
  const merged: LiveJob[] = [];
  for (const job of [...primary, ...secondary]) {
    const key = jobDedupeKey(job);
    const titleKey = job.title.toLowerCase().replace(/\W+/g, " ").trim() + "|" + job.company.toLowerCase().replace(/\W+/g, " ").trim();
    if (seenUrl.has(key) || (job.company && seenTitle.has(titleKey))) continue;
    seenUrl.add(key);
    if (job.company) seenTitle.add(titleKey);
    const copy: LiveJob & { posted?: string } = { ...job };
    delete copy.posted;
    merged.push(copy);
    if (merged.length >= targetCount) break;
  }
  return merged;
}

type RawRow = { url?: string; title?: string; description?: string };

async function runFirecrawlQuery(key: string, query: string, limit: number): Promise<{ limited: boolean; rows: RawRow[] }> {
  const delays = [0, 1200, 2500];
  for (let attempt = 0; attempt < delays.length; attempt++) {
    if (delays[attempt]! > 0) {
      await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
    }
    try {
      const response = await fetch("https://api.firecrawl.dev/v2/search", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ query, limit }),
        signal: AbortSignal.timeout(15_000),
      });
      if (response.status === 429) {
        if (attempt < delays.length - 1) continue;
        return { limited: true, rows: [] };
      }
      if (!response.ok) return { limited: false, rows: [] };
      const payload = (await response.json()) as {
        data?: RawRow[] | { web?: RawRow[] };
      };
      const rows = Array.isArray(payload.data) ? payload.data : (payload.data?.web ?? []);
      return { limited: false, rows };
    } catch {
      if (attempt < delays.length - 1) continue;
      return { limited: false, rows: [] };
    }
  }
  return { limited: true, rows: [] };
}

function collectValidJobs(rawRows: RawRow[], targetCount: number): LiveJob[] {
  const seen = new Set<string>();
  const valid: LiveJob[] = [];
  for (const item of rawRows) {
    const url = item.url?.trim();
    const title = item.title?.trim();
    if (!url || !title || seen.has(url)) continue;
    const candidate = { url, title, snippet: (item.description ?? "").trim() };
    if (!isIndividualUaePosting(candidate)) continue;
    seen.add(url);
    valid.push(readPosting(candidate));
    if (valid.length >= targetCount) break;
  }
  return valid;
}

export async function searchLiveJobs(
  role: string,
  emirate: string,
  limit: number,
  description = "",
): Promise<JobSearchResponse> {
  const status = platformStatus();
  if (!status.firecrawlConfigured) {
    return {
      firecrawlConfigured: false,
      mode: "setup",
      aiConfigured: status.aiConfigured,
      jobs: [],
      notice: "Live UAE jobs are not available yet.",
    };
  }

  const phrase = searchPhrase(role, description).replace(/"/g, "");
  const targetCount = Math.min(10, Math.max(limit, 5));
  const keyStr = cacheKey(phrase, emirate, targetCount);

  // 1. Fast in-memory cache check
  const memHit = getMemoryCache(keyStr);
  if (memHit) return { ...memHit, cached: true };

  // 2. Upstash Redis cache check (shared across all serverless instances)
  if (status.storageConfigured) {
    const rawCached = await redisCommand(["GET", keyStr]);
    if (typeof rawCached === "string" && rawCached) {
      try {
        const parsed = JSON.parse(rawCached) as JobSearchResponse;
        if (parsed && Array.isArray(parsed.jobs) && parsed.jobs.length > 0) {
          setMemoryCache(keyStr, parsed);
          return { ...parsed, cached: true };
        }
      } catch {
        // Ignore corrupt cache entry
      }
    }
  }

  // 3. In-flight request coalescing (prevents thundering herd on concurrent identical searches)
  const existing = inFlight.get(keyStr);
  if (existing) return existing;

  const task = (async (): Promise<JobSearchResponse> => {
    const place = /united arab emirates/i.test(emirate) ? 'Dubai OR "Abu Dhabi" OR UAE' : emirate;
    const apiKey = process.env.FIRECRAWL_API_KEY ?? "";
    let anyLimited = false;

    // 1. Structured UAE listings first (title, company, emirate, posting date) — no search credits.
    const linkedIn = await fetchLinkedInJobs(phrase, emirate);
    let primary = filterRelevantJobs(linkedIn.jobs, phrase);
    if (linkedIn.jobs.length >= 10 && primary.length < targetCount) {
      const more = await fetchLinkedInJobs(phrase, emirate, 10);
      primary = filterRelevantJobs([...linkedIn.jobs, ...more.jobs], phrase);
    }

    // Drop stale postings (older than ~120 days) when the date is known.
    const cutoff = Date.now() - 120 * 24 * 60 * 60 * 1000;
    primary = primary.filter((job) => !job.posted || new Date(job.posted + "T00:00:00Z").getTime() >= cutoff);

    let jobs = mergeJobs(primary, [], targetCount);

    // Role synonyms for niches where the exact phrase is rarely used in UAE ads.
    const alternate = alternatePhrase(phrase);
    if (jobs.length < 5 && alternate && !linkedIn.limited) {
      const alt = await fetchLinkedInJobs(alternate.query, emirate);
      const altJobs = alt.jobs.filter((job) => alternate.match.test(job.title));
      jobs = mergeJobs(jobs, altJobs, targetCount);
    }

    // 2. Supplement from job-board search results only when the structured source is thin.
    if (jobs.length < Math.min(6, targetCount) && apiKey) {
      const collected: RawRow[] = [];
      const q1 = phrase + " " + place + " site:linkedin.com/jobs/view OR site:ae.indeed.com/viewjob";
      const r1 = await runFirecrawlQuery(apiKey, q1, 20);
      collected.push(...(await resolveRows(r1.rows)));
      if (r1.limited) anyLimited = true;
      let board = collectValidJobs(collected, 20);
      if (mergeJobs(primary, filterRelevantJobs(board, phrase), targetCount).length < Math.min(5, targetCount)) {
        const q2 = phrase + " UAE site:bayt.com/en/uae/jobs OR site:gulftalent.com/uae/jobs OR site:naukrigulf.com OR site:glassdoor.ae/job-listing";
        const r2 = await runFirecrawlQuery(apiKey, q2, 10);
        collected.push(...(await resolveRows(r2.rows)));
        if (r2.limited) anyLimited = true;
        board = collectValidJobs(collected, 20);
      }
      jobs = mergeJobs(primary, filterRelevantJobs(board, phrase), targetCount);
      if (jobs.length < 3) jobs = mergeJobs(jobs, board, targetCount);
    }

    const result: JobSearchResponse = {
      firecrawlConfigured: true,
      mode: "live",
      aiConfigured: status.aiConfigured,
      jobs,
      cached: false,
      notice:
        jobs.length > 0
          ? "Live UAE roles found across major job boards."
          : anyLimited || linkedIn.limited
            ? "Live search is busy right now. Please try again in a moment."
            : "No matching roles were found just now. Try a broader job title.",
    };

    // Only cache non-empty results so transient upstream glitches never poison cache
    if (jobs.length > 0) {
      setMemoryCache(keyStr, result);
      if (status.storageConfigured) {
        await redisCommand(["SET", keyStr, JSON.stringify(result), "EX", REDIS_TTL_SECONDS]);
      }
    }

    return result;
  })();

  inFlight.set(keyStr, task);
  try {
    return await task;
  } finally {
    inFlight.delete(keyStr);
  }
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "source";
  }
}
