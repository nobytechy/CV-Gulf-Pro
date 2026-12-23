# CV Gulf

A standalone UAE CV studio. Write in English or Arabic, keep both versions, and download PDF or Word. Drafts stay in the browser. Writing tools call xAI from Vercel functions, so the API key never reaches the client.

## Scripts

```bash
npm install
npm run dev
npm test
npm run typecheck
npm run build
```

## Environment

Copy `.env.example` to `.env` for local development, and set the same variables in the Vercel project.

| Variable | Required | Purpose |
| --- | --- | --- |
| `AUTH_SECRET` | **Yes** | Signs sessions. At least 16 random characters (`openssl rand -hex 32`). Deployed sites refuse to run without it. |
| `UPSTASH_REDIS_REST_URL` | **Yes** | Accounts, payments, admin settings, alerts. Without Redis the app only works on one server instance. |
| `UPSTASH_REDIS_REST_TOKEN` | **Yes** | Server-only. Move the database to pay-as-you-go before paid ads (free tier: 500K commands/month). |
| `PAYNOW_INTEGRATION_ID` | For payments | PayNow integration id (USD integration). |
| `PAYNOW_INTEGRATION_KEY` | For payments | PayNow integration key. Server-only. |
| `PAYNOW_RESULT_URL` | For payments | `https://www.<domain>/api/payments/paynow/webhook` (use the domain that does not redirect). |
| `PAYNOW_RETURN_URL` | For payments | `https://www.<domain>/dashboard?payment=return` |
| `PAYNOW_AMOUNT` | No | Starting USD price before an admin changes it. Default `13.50`. |
| `PRICE_LABEL` | No | Starting price label shown to customers. Default `49 AED`. |
| `ADMIN_EMAILS` | For the admin panel | Comma-separated account emails allowed into `/admin`. |
| `APP_URL` | No | Public site URL used in password-reset emails. Defaults to the request origin. |
| `RESEND_API_KEY` | For email | Support emails and password-reset links. The sending domain must be verified in Resend. |
| `SUPPORT_EMAIL`, `SUPPORT_FROM_EMAIL` | No | Support inbox and sender. |
| `XAI_API_KEY` | For AI features | Server-only key for xAI. |
| `XAI_MODEL` | No | AI model name. |
| `FIRECRAWL_API_KEY` | For live job search | Blank shows a setup preview and returns no listings. |
| `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE_NAME` | For WhatsApp alerts | Meta Cloud API. `WHATSAPP_TEMPLATE_LANG` (default `en`) must match the approved template. |
| `CRON_SECRET` | For WhatsApp alerts | Required. Vercel sends it to the daily alert cron. |
| `MOCK_INTERVIEW_DAILY_LIMIT` | No | Mock interview requests per account per day. Default 150. |

Building and preview work without PayNow, Firecrawl, or WhatsApp credentials. The jobs panel does not invent listings when Firecrawl is unset.

## Developer handoff

### Hosting on Netlify

The same code also runs on Netlify. `netlify.toml` builds the site into `dist`, sends `/api/*` to `netlify/functions/api.mts` (which calls the same router as the Vercel functions), and `netlify/functions/job-alerts-cron.mts` runs the WhatsApp alerts daily at 08:00 UTC. Set the same environment variables in Netlify; use your Netlify address in `PAYNOW_RESULT_URL` and `PAYNOW_RETURN_URL`.

### PayNow (Lifetime Access)

PayNow has no AED, so customers are charged in **USD** (default $13.50, shown as "49 AED (about $13.50)"). The admin panel can change the price.

1. `POST /api/payments/paynow/initiate` (signed-in user) creates a reference, signs the request (SHA-512), and checks the hash on PayNow's reply before redirecting.
2. PayNow posts the status to `PAYNOW_RESULT_URL`. The webhook accepts only hash-valid messages for references we created, confirms the status by polling PayNow, and checks the amount.
3. `Paid`, `Awaiting Delivery` and `Delivered` unlock. `Refunded` and `Disputed` remove access.
4. The return URL carries `?ref=`. The site polls `GET /api/payments/paynow/status`, so a slow or lost webhook never leaves a paying customer locked.

Test mode: PayNow only completes test payments for the merchant account's own email, so sign up on the site with that email when testing.

### Admin panel (`/admin`)

Sign in with an account listed in `ADMIN_EMAILS`, then enter the PIN. The first PIN is **0000** and must be replaced by a strong PIN (6 to 12 digits, no repeats or runs) before anything else opens. Five wrong PINs in a row lock admin for 15 minutes (correct PINs never count). **Forgot the PIN?** In the Upstash console CLI run `DEL cvgulf:admin:pin`; the PIN goes back to 0000 and must be changed again on the next sign-in. Only someone with Upstash access can do this.

The panel sets each tool to **Free** (anyone), **Sign-in** (any account) or **Paid** (Lifetime Access), sets the price, lists customers and payments, gives or removes Lifetime Access by hand, shows which services are connected, and logs every admin action. Switches are enforced on the server (`server/settings.ts`) and apply within a minute, with no redeploy. CV files are generated in the browser, so the download switch is enforced there.

### Firecrawl

`POST /api/jobs/search` and `POST /api/jobs/match` call `https://api.firecrawl.dev/v2/search` only when `FIRECRAWL_API_KEY` is set. Results are read from `data.web`, or from `data` when that value is already an array. The query is limited to Bayt, GulfTalent, Naukrigulf, LinkedIn jobs, Indeed UAE, and Dubai Careers.

With no key, both routes return `firecrawlConfigured: false`, `mode: "setup"`, and `jobs: []`. The builder copy says this is a setup preview, not a live scrape. Do not add sample jobs in that branch.

### Meta WhatsApp Business Cloud API

1. In Meta Business Manager, add WhatsApp and register the sender number.
2. Create a template with one body variable for the job lines, and wait until it is approved.
3. Set `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, and `WHATSAPP_TEMPLATE_NAME`.
4. Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` so `POST /api/alerts/whatsapp` can store numbers. Without Redis or Meta, the route returns `mode: "demo"` and sends nothing.
5. `GET /api/cron/job-alerts` runs daily at 08:00 UTC (weekly subscribers on Mondays). It sends only when storage, Firecrawl, and WhatsApp are all configured, and only for jobs Firecrawl returned. `CRON_SECRET` is required and must match `Authorization: Bearer`. Alerts need a signed-in account and are tied to it.
6. The sender in `server/alerts.ts` posts a template message to `https://graph.facebook.com/v21.0/{WHATSAPP_PHONE_NUMBER_ID}/messages`. Adjust the template components if the approved template uses more than one variable.

`GET /api/health` reports `aiConfigured`, `firecrawlConfigured`, `paynowConfigured`, `whatsappConfigured`, and `storageConfigured`. It never returns secret values.

## Vercel

`vercel.json` builds the Vite app into `dist` and rewrites every non-API path to `index.html`. These files are the serverless routes:

- `GET /api/health` — configuration booleans only (`aiConfigured`, `firecrawlConfigured`, `paynowConfigured`, `whatsappConfigured`, `storageConfigured`)
- `POST /api/cv/draft` — draft a summary, skills, and bullets
- `POST /api/cv/summary` — rewrite the summary
- `POST /api/cv/bullets` — rewrite experience bullets
- `POST /api/cv/skills` — suggest skills
- `POST /api/cv/translate` — translate the active CV between English and Arabic
- `POST /api/cv/insights` — UAE sector guidance, labeled as AI-generated
- `POST /api/cv/match` — ATS-style match against a pasted job description
- `POST /api/cv/parse` — structure pasted text or an uploaded `.txt`, `.pdf`, or `.docx`
- `POST /api/cv/cover-letter` — draft a cover letter from a job description (free; no Paynow step)
- `POST /api/payments/paynow/initiate`, `POST /api/payments/paynow/webhook`, `GET /api/payments/paynow/status` — PayNow checkout
- `GET /api/settings` — public price and tool switches; `/api/admin/*` — admin panel API
- `POST /api/jobs/search` and `POST /api/jobs/match` — Firecrawl search, empty setup state without a key
- `POST /api/alerts/whatsapp` and `DELETE /api/alerts/whatsapp` — Meta WhatsApp alerts, demo mode without keys
- `GET /api/cron/job-alerts` — daily alert cron (weekly subscribers on Mondays); needs `CRON_SECRET`

Functions allow up to 60 seconds. Request bodies stay under Vercel’s 4.5 MB limit; uploads are rejected above 3.5 MB.

### Job-hunting toolkit and mock interview

- `/toolkit`: always free. Interview preparation, follow-up rhythm, copyable emails, networking guidance and event search.
- `/applications`: always free for signed-in users. Stored in the browser and synced through `GET/PUT /api/applications` (Redis when configured).
- `POST /api/networking-events`: signed-in users only. Uses `FIRECRAWL_API_KEY`; without it the route returns `configured: false` and no events. It never invents events.
- `/mock-interview`: paid lifetime members only. `POST /api/mock-interview` checks the signed session and stored account (`unlocked`) and returns 401/402 otherwise. `action: "turn"` returns the interviewer's next spoken line; `action: "evaluate"` returns the scorecard JSON. Uses `XAI_API_KEY` / `XAI_MODEL` like the other AI routes.

## Templates

Classic, Modern, and Creative. Each one changes the PDF and Word structure. Older stored template values still open as one of these three. Arabic files embed IBM Plex Sans Arabic, keep phone and email runs left to right, and place Word bullets on the right.

Accounts use `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/unlock`, and `PUT /api/auth/library`. Passwords are hashed with scrypt. The session is an HttpOnly signed cookie. When Redis is configured, accounts and CV library metadata are stored there as well. Without it, the signed account cookie and the server process keep sign-in working. Lifetime access is a flag on the account. The unlock button is not a completed payment. Full CV bodies and the executive video stay in the browser’s IndexedDB. To move videos to private object storage, upload the blob inside `saveVideo` in `src/lib/library.ts` and keep only the object key. `api/auth/[...path].ts` is the seventh serverless function and delegates to the same router.
