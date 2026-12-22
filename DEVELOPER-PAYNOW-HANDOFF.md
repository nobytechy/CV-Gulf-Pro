# CV Gulf Pro — Developer PayNow & Production Infrastructure Handoff

> **Updated (paynow-integration branch):** the PayNow flow, environment variables and the new admin panel are described in `README.md`, which is now the source of truth. Key changes: price charged in USD (default 13.50), webhook confirms by polling PayNow and checks the amount, return page confirms payment, refunds and disputes remove access, `AUTH_SECRET` and `CRON_SECRET` are required, and `/admin` controls prices and Free / Sign-in / Paid per tool.

## 1. Tech Stack
- **Language:** TypeScript (strict mode)
- **Frontend:** React 19, Vite 6, Tailwind CSS 4, React Router 7
- **Backend:** TypeScript Node.js Serverless Functions on Vercel (`api/` + `server/`)
- **Domain:** `https://cvgulfpro.com` (Vercel project `prj_Y5wv4PnhnetrBi0nXhpPVNspVkRe`)

## 2. PayNow Payment Integration Architecture
The unverified `POST /api/auth/unlock` demo route is **locked down** (returns HTTP `402 payment_required` in production). Lifetime Access (`unlocked: true`) is granted **only** after a verified server-side payment callback.

### Key Files
| File | Role |
|---|---|
| `server/payments-paynow.ts` | Production PayNow initiate + SHA-512 webhook verification + Redis payment tracking |
| `server/auth.ts` | Session/account storage + `markAccountUnlockedByEmail(email, reference)` + locked-down `/api/auth/unlock` |
| `src/lib/session.tsx` | `auth.unlock()` calls `POST /api/payments/paynow/initiate` and redirects to PayNow `browserurl` |
| `src/components/MembershipModal.tsx` | 49 AED Once-Off Lifetime Access modal wired directly to PayNow checkout |
| `api/payments/[...path].ts` | Vercel serverless entry point routing `/api/payments/paynow/*` |

### Endpoints
1. **`POST /api/payments/paynow/initiate`**
   - Requires authenticated session cookie (`401` if signed out).
   - Reads `PAYNOW_INTEGRATION_ID` & `PAYNOW_INTEGRATION_KEY` from Vercel env vars.
   - Returns `503 paynow_not_configured` cleanly until credentials are added.
   - When configured: generates reference `CVGP-<timestamp>-<hex>`, computes PayNow SHA-512 hash, persists pending checkout record, calls PayNow `initiatetransaction`, and returns `{ redirectUrl, pollUrl, reference, amount: "49.00", currency: "AED" }`.
2. **`POST /api/payments/paynow/webhook`**
   - Accepts PayNow server-to-server result callback (`application/x-www-form-urlencoded` or JSON).
   - Verifies PayNow SHA-512 `hash` with `PAYNOW_INTEGRATION_KEY` (or `x-paynow-signature` HMAC-SHA256 with `PAYNOW_WEBHOOK_SECRET`). Rejects invalid signatures with `403`.
   - When `status` is `Paid` (or `Awaiting Delivery` / `Delivered`), records payment as paid and calls `markAccountUnlockedByEmail(email, reference)` so the user's Lifetime Access activates permanently.

## 3. Required Vercel Environment Variables

### Already Configured
- `XAI_API_KEY` — AI CV, Cover Letter, Resignation, Insights & Live Mock Interview engine
- `FIRECRAWL_API_KEY` — Live UAE job search & UAE networking events
- `AUTH_SECRET` — Session cookie signing secret

### To Add Before Paid Ad Traffic Goes Live
| Env Var | Purpose | Required? |
|---|---|---|
| `PAYNOW_INTEGRATION_ID` | PayNow Merchant Integration ID | Required for live 49 AED checkout |
| `PAYNOW_INTEGRATION_KEY` | PayNow Merchant Integration Key (SHA-512 signing & verification) | Required for live 49 AED checkout |
| `PAYNOW_RETURN_URL` | Browser return URL (default: `https://cvgulfpro.com/dashboard?payment=return`) | Optional override |
| `PAYNOW_RESULT_URL` | Server webhook URL (default: `https://cvgulfpro.com/api/payments/paynow/webhook`) | Optional override |
| `PAYNOW_WEBHOOK_SECRET` | Optional secondary HMAC-SHA256 header secret | Optional |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST URL for persistent accounts, full CVs, applications, paid unlocks, job cache & distributed rate limiting | **Strongly recommended before ads** |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST Token | **Strongly recommended before ads** |
| `RESEND_API_KEY` | Resend API key so `/api/support` emails forward directly to `support@cvgulfpro.com` | **Recommended before ads** |
| `SUPPORT_EMAIL` | Destination support inbox (default: `support@cvgulfpro.com`) | Optional |
| `SESSION_SECRET` | Optional alias for `AUTH_SECRET` | Optional |

## 4. Verification Commands
```bash
npx tsc --noEmit
npm test
npm run build
```
