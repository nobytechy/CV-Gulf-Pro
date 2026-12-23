/**
 * Netlify scheduled function: daily WhatsApp job alerts at 08:00 UTC.
 * Calls the same cron route as Vercel, with CRON_SECRET and a 25-second budget
 * (Netlify scheduled functions stop at 30 seconds).
 */
import { route } from "../../server/router.js";

export default async () => {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    console.error("CRON_SECRET is not set; skipping job alerts.");
    return;
  }
  const response = await route(
    new Request("https://cron.local/api/cron/job-alerts", {
      headers: { authorization: `Bearer ${secret}`, "x-cron-budget-ms": "25000" },
    }),
  );
  console.log("Job alerts:", response.status, await response.text());
};

export const config = { schedule: "0 8 * * *" };
