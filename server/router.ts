import {
  bulletsRoute,
  draftRoute,
  insightsRoute,
  matchRoute,
  skillsRoute,
  summaryRoute,
  translateRoute,
} from "./cv-routes.js";
import { json } from "./http.js";
import { platformStatus } from "./status.js";

const routes: Record<string, (request: Request) => Promise<Response>> = {
  "/api/cv/draft": draftRoute,
  "/api/cv/summary": summaryRoute,
  "/api/cv/bullets": bulletsRoute,
  "/api/cv/skills": skillsRoute,
  "/api/cv/translate": translateRoute,
  "/api/cv/insights": insightsRoute,
  "/api/cv/match": matchRoute,
};

export async function route(request: Request) {
  const pathname = new URL(request.url).pathname.replace(/\/$/, "") || "/";
  if (pathname === "/api/health") {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return json({ error: "Method not allowed", code: "method" }, 405);
    }
    return json(platformStatus());
  }
  if (pathname === "/api/cv/parse") {
    const { parseRoute } = await import("./parse-route.js");
    return parseRoute(request);
  }
  if (pathname === "/api/cv/cover-letter") {
    const { coverLetterRoute } = await import("./cover-letter.js");
    return coverLetterRoute(request);
  }
  if (pathname === "/api/cv/resignation") {
    const { resignationRoute } = await import("./resignation.js");
    return resignationRoute(request);
  }
  if (pathname === "/api/cv/benchmarks") {
    const { benchmarksRoute } = await import("./benchmarks.js");
    return benchmarksRoute(request);
  }
  if (pathname === "/api/mock-interview") {
    const { mockInterviewRoute } = await import("./mock-interview.js");
    return mockInterviewRoute(request);
  }
  if (pathname === "/api/networking-events") {
    const { networkingEventsRoute } = await import("./networking-events.js");
    return networkingEventsRoute(request);
  }
  if (pathname === "/api/applications") {
    const { applicationsRoute } = await import("./applications.js");
    return applicationsRoute(request);
  }
  if (pathname === "/api/support") {
    const { supportRoute } = await import("./support.js");
    return supportRoute(request);
  }
  if (pathname === "/api/auth/library") {
    const { libraryRoute } = await import("./library.js");
    return libraryRoute(request);
  }
  if (pathname === "/api/auth/signup" || pathname === "/api/auth/login" || pathname === "/api/auth/logout" || pathname === "/api/auth/me" || pathname === "/api/auth/unlock") {
    const { authRoute } = await import("./auth.js");
    const action = pathname.slice("/api/auth/".length) as "signup" | "login" | "logout" | "me" | "unlock";
    return authRoute(request, action);
  }
  if (pathname === "/api/payments/paynow/initiate") {
    const { paynowInitiateRoute } = await import("./payments-paynow.js");
    return paynowInitiateRoute(request);
  }
  if (pathname === "/api/payments/paynow/webhook") {
    const { paynowWebhookRoute } = await import("./payments-paynow.js");
    return paynowWebhookRoute(request);
  }
  if (pathname === "/api/checkout/create-session") {
    const { createCheckoutRoute } = await import("./checkout.js");
    return createCheckoutRoute(request);
  }
  if (pathname === "/api/checkout/verify") {
    const { verifyCheckoutRoute } = await import("./checkout.js");
    return verifyCheckoutRoute(request);
  }
  if (pathname === "/api/jobs/search") {
    const { searchJobsRoute } = await import("./jobs.js");
    return searchJobsRoute(request);
  }
  if (pathname === "/api/jobs/match") {
    const { matchJobsRoute } = await import("./jobs.js");
    return matchJobsRoute(request);
  }
  if (pathname === "/api/alerts/whatsapp") {
    const { whatsAppAlertRoute } = await import("./alerts.js");
    return whatsAppAlertRoute(request);
  }
  if (pathname === "/api/cron/job-alerts") {
    const { jobAlertsCronRoute } = await import("./alerts.js");
    return jobAlertsCronRoute(request);
  }
  const handler = routes[pathname];
  if (!handler) return json({ error: "Not found", code: "not_found" }, 404);
  return handler(request);
}
