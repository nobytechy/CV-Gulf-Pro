/**
 * Netlify adapter: runs the same API as the Vercel functions in /api.
 * netlify.toml rewrites /api/* here; the router sees the original /api/... path.
 */
import { route } from "../../server/router.js";

export default async (request: Request) => {
  const url = new URL(request.url);
  url.pathname = url.pathname.replace(/^\/\.netlify\/functions\/api/, "/api");
  if (!url.pathname.startsWith("/api")) url.pathname = `/api${url.pathname}`;
  const method = request.method.toUpperCase();
  const body = method === "GET" || method === "HEAD" ? undefined : await request.arrayBuffer();
  return route(new Request(url, { method, headers: request.headers, body }));
};
