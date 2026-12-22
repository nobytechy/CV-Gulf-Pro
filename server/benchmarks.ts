import { json } from "./http.js";
import { quoteBenchmarks } from "../src/lib/salary-benchmarks.js";

export function benchmarksRoute(request: Request) {
  if (request.method !== "GET" && request.method !== "HEAD") return json({ error: "Method not allowed", code: "method" }, 405);
  const url = new URL(request.url);
  return json(
    quoteBenchmarks({
      sector: url.searchParams.get("sector") ?? undefined,
      role: url.searchParams.get("role") ?? undefined,
      emirate: url.searchParams.get("emirate") ?? undefined,
      experience: url.searchParams.get("experience") ?? undefined,
    }),
  );
}
