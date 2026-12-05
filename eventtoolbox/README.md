# EventToolbox

**Every Tool. Every Event.** — *Better tools. Better events.*

A utility website for event organisers: calculators, planners, document generators and reports. It is **not** a ticketing platform; organisers keep using Eventbrite (or anything else) and use EventToolbox alongside it.

- React 18 + TypeScript + Vite + Tailwind CSS + Lucide icons
- Public pages are **prerendered to static HTML** at build time (unique titles, descriptions, canonical URLs, Open Graph, JSON-LD, sitemap)
- Event projects live **in the customer's browser** (IndexedDB), with JSON backup/restore
- Payments: **Stripe Checkout + webhooks**, verified server-side on **Cloudflare Pages Functions** with a minimal **Cloudflare D1** licence database
- No paid AI APIs, no external ticketing APIs, no compulsory subscriptions. Target fixed running cost at launch: **£0** (Cloudflare free tier). Stripe charges per-transaction fees, and Cloudflare free-tier limits apply (see *Costs and limits*).

---

## Contents

1. [Quick start](#quick-start)
2. [Folder structure](#folder-structure)
3. [Architecture](#architecture)
4. [Local development](#local-development)
5. [Testing](#testing)
6. [Cloudflare deployment](#cloudflare-deployment)
7. [Stripe configuration](#stripe-configuration)
8. [Database migrations](#database-migrations)
9. [Adding a new tool](#adding-a-new-tool)
10. [Updating prices](#updating-prices)
11. [Licence administration and recovery](#licence-administration-and-recovery)
12. [Completed-feature checklist](#completed-feature-checklist)
13. [Remaining-development checklist](#remaining-development-checklist)
14. [Known limitations](#known-limitations)
15. [Costs and limits](#costs-and-limits)

---

## Quick start

```bash
cd eventtoolbox
npm install
npm run dev          # front end only, http://localhost:5173 (no payment API)
npm test             # 99 unit tests (calculators, storage, payments, licences)
npm run build        # typecheck + client build + SSR prerender + sitemap
```

To run the **full stack** (Pages Functions + local D1) as it will run in production:

```bash
cp .dev.vars.example .dev.vars          # then fill in SESSION_SECRET (see file)
npx wrangler d1 migrations apply eventtoolbox --local
npm run build
npm run preview                         # wrangler pages dev dist → http://localhost:8788
```

---

## Folder structure

```
eventtoolbox/
├── functions/                 Cloudflare Pages Functions (server)
│   ├── _middleware.ts         Guards /assets/premium/* with a server-validated licence session
│   ├── _lib/
│   │   ├── handlers.ts        All endpoint logic as testable (Request, Env) functions
│   │   ├── licence.ts         Licence creation, key issue, sessions, refunds/revocation
│   │   ├── stripe.ts          Fetch-based Stripe client + webhook signature verification
│   │   ├── crypto.ts          Key generation, hashing, HMAC, constant-time compare
│   │   ├── ratelimit.ts       D1 fixed-window rate limiter
│   │   ├── http.ts            JSON responses, cookies, CSRF/origin checks
│   │   └── env.ts             Env typing and configuration checks
│   └── api/                   Thin route adapters (config, checkout, stripe-webhook, licence/*, admin/*, dev/*)
├── migrations/0001_init.sql   D1 schema (licences, webhook_events, rate_limits, licence_events)
├── shared/pricing.ts          Central pricing config — used by BOTH browser and server
├── public/                    Static files: _headers (CSP etc.), _redirects, _routes.json, robots.txt, brand/
├── scripts/
│   ├── prerender.mjs          Renders public routes to HTML, writes sitemap.xml, 404 and workspace shell
│   └── generate-images.cjs    Regenerates PNG icons and the Open Graph image from the SVG logo
├── src/
│   ├── engines/               Pure calculation engines (finance, operations, budget, forecast,
│   │                          cashflow, timeline, runsheet, campaign, tasks, report, readiness, eventSummary)
│   ├── documents/             Document model, templates (conditional logic), context builder, PDF/HTML renderers
│   ├── registry/              Tool registry (all 160 tools), categories, search
│   ├── storage/               IndexedDB wrapper, repository, migrations, backup validation, prefs, demo project
│   ├── premium/               PremiumContext (entitlement comes only from the server)
│   ├── tools/
│   │   ├── framework.tsx      Shared tool state/output API
│   │   ├── components.ts      Tool id → lazy component map
│   │   ├── free/              10 free tools
│   │   └── premium/           10 premium tools (emitted to assets/premium/, licence-gated)
│   ├── pages/                 Public pages (home, tools, pricing, content, payments, ToolPage shell)
│   ├── workspace/             Customer workspace (dashboard, events, event workspace, settings…)
│   ├── layouts/               Public and workspace layouts
│   ├── components/            Reusable UI (fields, stats, modals, charts, logo, search, cards)
│   ├── content/               Tool guidance, FAQs, help centre, blog articles, legal drafts
│   ├── seo/                   Route metadata (used at runtime and by the prerenderer)
│   ├── lib/                   Formatting, CSV, exporters (CSV/XLSX/PDF)
│   └── config/                Site settings and currencies
└── tests/
    ├── unit/                  Vitest: engines, storage/backup, registry/search, payments/licences (SQLite-backed D1 shim)
    └── e2e/smoke.mjs          Playwright end-to-end checks against `wrangler pages dev`
```

---

## Architecture

### Data stays on the device

Projects, budgets, tasks, run-sheets, sales records, cash flow, documents and templates are stored in **IndexedDB** (`src/storage/idb.ts`, database `eventtoolbox`, v1). Lightweight preferences (currency, formats, favourites, recent tools, last backup date) are in **localStorage**. Every record carries `schemaVersion`; `src/storage/migrations.ts` upgrades older records on read. Imports are validated and sanitised (`src/storage/backup.ts`): size limit, JSON parse guard, format/version marker, type coercion, prototype-pollution key stripping, length caps.

Nothing about a customer's event is sent to the server. The server only knows what is needed for payment verification, licence entitlement and recovery.

### Shared event data

A project's core fields (ticket price, capacity, expected attendance, budget, other revenue) and collections (budget lines, tasks, run-sheet, sales, cash items, document settings) are shared between tools:

- tools pre-fill from the project (`useToolState(ctx, defaults, fromProject)`),
- “Save to event” stores the tool's inputs in `project.toolData[toolId]` and can update shared fields (e.g. the Ticket Pricing tool can set the event's ticket price),
- the event dashboard (`src/engines/eventSummary.ts`) is **derived**, so editing the ticket price immediately updates projected revenue, profit and break-even.

### Premium access (security model)

1. **Checkout** — `POST /api/checkout {plan}`. The server maps the plan to a Stripe Price ID from environment variables; client-sent prices are ignored. Founding-member availability is checked against D1.
2. **Webhook** — `POST /api/stripe-webhook`. The `Stripe-Signature` header is verified (HMAC-SHA256, 5-minute tolerance, constant-time compare). Event IDs are recorded for idempotency. The session is **re-fetched from Stripe** with line items before a licence is created, and the plan is derived from the Price ID. `checkout_session_id` is UNIQUE, so duplicates cannot create two licences. Full refunds set `refunded`; disputes set `revoked`.
3. **Claim** — the success page calls `POST /api/licence/claim {sessionId}`. The server retrieves the session **from Stripe** (never trusting the URL), creates the licence if the webhook hasn't arrived yet, and issues a licence key **once**. Only a SHA-256 hash and the last 4 characters are stored.
4. **Session** — activation sets an `HttpOnly; Secure; SameSite=Lax` cookie containing a signed (HMAC) payload: licence id, session epoch and expiry. `GET /api/licence/status` re-checks the licence in D1 on every call (expiry, refund, revocation, epoch).
5. **Premium code** — premium tool modules are emitted to `assets/premium/` and `functions/_middleware.ts` refuses to serve them without a valid session. **Limitation:** code delivered to a licensed browser can be copied by that user; the guard stops casual access, not determined copying.
6. Nothing grants premium from a URL, localStorage, a JS variable, client price data or an unverified session ID. A development-only “preview” toggle exists in `npm run dev` builds and is compiled out of production builds (`import.meta.env.DEV`).

Other protections: same-origin + JSON content-type checks on state-changing endpoints (CSRF), D1 rate limits (checkout, claim, activation, key rotation), strict CSP and security headers (`public/_headers`), CSV/XLSX formula-injection neutralising, local-only logo processing, no logging of event data.

### Development mode

If Stripe secrets are missing, `/api/config` reports `paymentsConfigured: false`, the checkout page shows a clearly labelled “Development mode — payments not configured” notice and the API returns **503**. Nothing is simulated. When `ENVIRONMENT=production`, missing configuration fails closed with a generic “temporarily unavailable” message.

For local testing of premium tools, `POST /api/dev/unlock` issues a dev session **only** when `ENVIRONMENT` is not `production`, `ALLOW_DEV_UNLOCK=true` and the host is `localhost`. Dev sessions are rejected if the environment is later production.

### SEO

`npm run build` runs `vite build`, then an SSR build of `src/entry-server.tsx`, then `scripts/prerender.mjs`, which renders every public route (`publicRoutes()` in `src/seo/meta.ts`) to `dist/<route>.html` with unique `<title>`, description, canonical, robots, Open Graph/Twitter tags and JSON-LD (Organization, WebSite, WebApplication, BreadcrumbList, FAQPage, Article). It also writes `sitemap.xml` and `robots.txt` (with `VITE_SITE_URL`). Workspace, checkout and payment pages are `noindex`; planned tools return 404. `/app/*` is served from an empty client shell via `_redirects`.

---

## Local development

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server (front end only). API calls fail gracefully; premium can be previewed via Settings → Developer options. |
| `npm run build` | Typecheck, client build, SSR prerender, sitemap. |
| `npm run preview` | `wrangler pages dev dist` — static site + Functions + local D1 on :8788. |
| `npm test` | Vitest unit tests. |
| `npm run e2e` | Playwright end-to-end checks (needs `npm run preview` running). |
| `npm run typecheck` | TypeScript only. |

Environment files:

- `.env` (copy `.env.example`) — **public** build-time settings: `VITE_SITE_URL`, `VITE_SUPPORT_EMAIL`, `VITE_COMPANY_NAME`.
- `.dev.vars` (copy `.dev.vars.example`) — **server secrets** for local Functions. Never commit it (it is git-ignored).

---

## Testing

- **Unit tests** (`tests/unit`, 99 tests): every calculator with independently checkable results (including the specification example: 200 × £25, £2,000 fixed, £5 variable → revenue £5,000, costs £3,000, profit £2,000, margin 40%, break-even 100), zero/empty/negative/huge/decimal inputs, capacity limits, impossible break-even, invalid dates, duplicate dates, budget/forecast/cash-flow/timeline/run-sheet/campaign/task/report engines, backup validation and corrupted imports, IndexedDB repository (via `fake-indexeddb`), registry integrity and search, CSV formula injection, and the payment/licence backend against a real SQLite database (`node:sqlite` D1 shim): price tampering, cross-site requests, missing config, founding limit, rate limits, invalid/stale/missing webhook signatures, duplicate webhooks, unpaid sessions, unknown prices, refunds and disputes, one-time key reveal, hashed key storage, forged cookies, expired/refunded licences, key rotation signing out other sessions, admin auth, dev unlock disabled in production.
- **End-to-end** (`tests/e2e/smoke.mjs`, 54 checks) against `wrangler pages dev`: homepage and search, the specification example in the real UI, validation messages, CSV/XLSX/PDF exports opened and checked, every free tool's example, premium gate, event creation and all 11 workspace tabs, shared data propagation, server-validated dev licence, every premium tool, document pack PDF, backup → delete → restore, corrupted import rejection, mobile layouts without horizontal scroll, every homepage link, and zero console/CSP errors.

```bash
npm run build && npm run preview &
BASE_URL=http://localhost:8788 npm run e2e
```

---

## Cloudflare deployment

### Automated (recommended)

```bash
npm install
npm run setup
```

The script asks for your Pages project name, domain, support email, company name and Stripe secret key, then: logs in to Cloudflare, creates the Pages project and D1 database, applies migrations, creates the Stripe products/prices (from `shared/pricing.ts`) and webhook, generates `SESSION_SECRET` and `ADMIN_TOKEN`, writes `.env` and `wrangler.toml`, builds, uploads the secrets, deploys and checks `/api/config`. It is safe to re-run: existing resources are reused. Run it with a **test** key first, test a purchase and refund, then run it again with your **live** key. The only manual step left is adding your custom domain in the Cloudflare dashboard (Pages → Custom domains).

`.setup-state.json` (git-ignored) keeps the generated session secret and admin token so re-runs don't sign everyone out. Keep it private. Stripe webhooks are pointed at the project's `*.pages.dev` address, which always reaches the deployment.

### Manual

1. **Create the D1 database**
   ```bash
   npx wrangler login
   npx wrangler d1 create eventtoolbox
   ```
   Copy the printed `database_id` into `wrangler.toml`.
2. **Apply migrations** to the remote database:
   ```bash
   npm run db:migrate:remote
   ```
3. **Create the Pages project** (dashboard → Workers & Pages → Create → Pages → connect the Git repository), with:
   - Root directory: `eventtoolbox`
   - Build command: `npm run build`
   - Build output: `dist`
   - Environment variable (build): `VITE_SITE_URL=https://your-domain`, `VITE_SUPPORT_EMAIL=…`, `NODE_VERSION=22`
4. **Bind D1**: Pages project → Settings → Functions → D1 bindings → variable `DB` → database `eventtoolbox` (Production and Preview).
5. **Set variables and secrets** (Settings → Environment variables; mark secrets as *Encrypted*):
   | Name | Production value |
   | --- | --- |
   | `ENVIRONMENT` | `production` |
   | `SITE_URL` | `https://your-domain` |
   | `SESSION_SECRET` | 32+ random bytes (encrypted) |
   | `STRIPE_SECRET_KEY` | `sk_live_…` (encrypted) |
   | `STRIPE_WEBHOOK_SECRET` | `whsec_…` (encrypted) |
   | `STRIPE_PRICE_EVENT_PASS` / `_PROFESSIONAL` / `_FOUNDING` / `_LIFETIME` | `price_…` |
   | `STRIPE_AUTOMATIC_TAX` | `true` only if Stripe Tax is configured |
   | `ADMIN_TOKEN` | long random string (encrypted) |
   Do **not** set `ALLOW_DEV_UNLOCK` in production.
6. **Custom domain**: Pages → Custom domains. Update `VITE_SITE_URL`/`SITE_URL` to match and redeploy.
7. Check: `https://your-domain/api/config` should report `"paymentsConfigured": true, "environment": "production"`.

The Content Security Policy in `public/_headers` allows only same-origin scripts and form posts to `checkout.stripe.com`. If you add analytics or other services, update it deliberately.

---

## Stripe configuration

1. In the Stripe dashboard (start in **test mode**), create one **Product** per plan with a **one-time Price** in GBP: Event Pass £19.99, Professional £79.99, Founding Member £49.99, Standard Lifetime £149.99.
2. Copy each Price ID into the matching `STRIPE_PRICE_*` variable.
3. Create a **webhook endpoint**: `https://your-domain/api/stripe-webhook`, events:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `charge.refunded`
   - `charge.dispute.created`
   Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
4. Optional: enable **Stripe Tax** and set `STRIPE_AUTOMATIC_TAX=true` so tax is calculated and shown at checkout. Decide your tax registration position with an accountant.
5. **Local testing with Stripe test mode**:
   ```bash
   stripe listen --forward-to localhost:8788/api/stripe-webhook   # prints a whsec_ for .dev.vars
   stripe trigger checkout.session.completed
   ```
   Put test keys in `.dev.vars` and use card `4242 4242 4242 4242`.
6. Before going live: run an end-to-end test purchase, a refund (access should end) and a duplicate webhook delivery (Stripe dashboard → resend), then switch to live keys.

---

## Database migrations

Migrations live in `migrations/` and are applied with Wrangler:

```bash
npx wrangler d1 migrations create eventtoolbox add_something   # creates migrations/000N_add_something.sql
npm run db:migrate:local
npm run db:migrate:remote
```

Never edit an applied migration; add a new one. Browser-side schema changes go in `src/storage/idb.ts` (`DB_VERSION` + `onupgradeneeded`) for new stores, and `src/storage/migrations.ts` (`migrateProject`, bump `PROJECT_SCHEMA_VERSION`) for record shape changes. Bump `BACKUP_VERSION` in `src/storage/backup.ts` only when old app versions cannot read the new format.

---

## Adding a new tool

1. **Engine** — add pure functions to `src/engines/` (reuse existing engines where possible) and unit tests in `tests/unit/` with independently verifiable expected results.
2. **Registry** — in `src/registry/tools.ts`, the tool already exists in `ROADMAP`. Add an entry to `LAUNCH` keyed by its roadmap name with `id`, `access`, `exports`, `related` and `inputs` (optionally `slug`/`name`). This marks it **available** everywhere: navigation, search, category pages, sitemap.
3. **Component** — create `src/tools/free/X.tsx` or `src/tools/premium/X.tsx`. Use `useToolState` and `useToolOutput` from `src/tools/framework.tsx` (provide `report()`, `saveData()`, `reset()`, `loadExample()` and optionally `applyToProject`). Register it in `src/tools/components.ts`. Premium components **must** live in `tools/premium/` so their code is licence-gated.
4. **Content** — add an entry to `src/content/toolContent.ts` (meta description, intro, how-to, worked example, methodology, assumptions, common mistakes, FAQs).
5. Run `npm test`, `npm run build` and the e2e test; the prerenderer warns if a page renders only a loading state.

The test `has exactly 20 available launch tools` in `tests/unit/storage.test.ts` should be updated when the launch set grows.

---

## Updating prices

1. Create a new Price in Stripe (Prices are immutable) and update the matching `STRIPE_PRICE_*` variable.
2. Update `amountMinor` (and if needed `features`/`terms`) in `shared/pricing.ts` so the website shows the same figure.
3. Rebuild and deploy. The server always charges the Stripe Price from the environment; `shared/pricing.ts` controls display, plan durations and the founding-member limit (`FOUNDING_MEMBER_LIMIT`).

---

## Licence administration and recovery

Customers who are still signed in can generate a replacement key from **Membership** (this signs out other browsers). For lost keys, verify the purchase (email + Stripe receipt), then:

```bash
# Look up licences by purchase email
curl -X POST https://your-domain/api/admin/licences -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" -d '{"action":"lookup","email":"customer@example.com"}'
# Reissue a key (old key and sessions stop working); send the returned key to the customer securely
curl -X POST … -d '{"action":"reissue","licenceId":"lic_…"}'
# Revoke / reinstate
curl -X POST … -d '{"action":"revoke","licenceId":"lic_…","reason":"chargeback"}'
curl -X POST … -d '{"action":"reinstate","licenceId":"lic_…"}'
```

Actions are recorded in `licence_events`.

---

## Completed-feature checklist

**Foundation**
- [x] Brand system (colours, Inter, tokens), SVG logo: mark, horizontal light/dark, favicon, PNG icons, OG image
- [x] Homepage: navigation, hero + product preview (labelled example data), instant search, 10 category cards with live counts, popular tools, how it works, benefits, pricing preview, 16 FAQs (12 on the homepage), full footer
- [x] Central registry of all 160 tools (ID, name, slug, category, description, keywords, icon, access, status, inputs, exports, related); planned tools clearly marked and never advertised as available
- [x] Search across names, descriptions, keywords and categories with keyboard-accessible suggestions
- [x] All public pages listed in the brief, with real content (legal pages marked as drafts for review)
- [x] Customer workspace: dashboard (stats, widgets, quick actions, backup reminder), My Events, create/edit, per-event workspace with 11 tabs, favourites, recent, saved documents, saved templates, downloads, import/export, membership, settings
- [x] Optional demonstration project, clearly labelled and deletable
- [x] Project actions: create, edit, duplicate, archive, delete, export, import, reset (destructive actions confirmed)

**Tools (20 implemented and tested)**
- [x] Free: Event Profit, Break-Even, Ticket Pricing, Event ROI, Booking Fee, Catering Cost, Staffing Cost, Attendance Estimator, Event Countdown, Event Readiness Checker
- [x] Premium: Advanced Event Budget Planner, Ticket Sales Forecasting, Event Cash Flow Planner, Event Timeline Generator, Event Marketing Campaign Builder, Event Run-Sheet Generator, Event Management Plan Builder, Complete Event Document Pack, Post-Event Report Generator, Event Project Planner
- [x] Every tool: breadcrumbs, description, Free/Premium badge, favourites, inputs, example data, reset, results, explanation, methodology, assumptions, common mistakes, FAQs, related tools, save to event, save as template, print, exports
- [x] Charts (lazy Chart.js) with accessible data tables
- [x] Document engine: editable sections, company, branding colour, local logo, version, revision date, prepared/approved by, placeholders and review flags, page numbers, PDF + printable HTML, combined pack with contents page

**Commercial**
- [x] Stripe Checkout with server-controlled Price IDs, webhook signature verification, idempotency, duplicate prevention, refunds/disputes, founding-member limit, one-time key reveal, hashed keys, signed HttpOnly sessions, expiry, key rotation, admin recovery, rate limiting, fail-secure dev/production behaviour, premium chunk gating

**Platform**
- [x] International currencies (12), number/date/time formats, metric/imperial preference, default tax rate, no automatic currency conversion
- [x] Prerendered SEO pages, sitemap, robots, canonical, OG, structured data, noindex on private pages, 404s for planned tools
- [x] CSP and security headers, CSRF checks, formula-injection protection, import validation
- [x] Accessibility: semantic HTML, labels, focus styles, keyboard alternatives to drag-and-drop, modal focus trap, reduced motion, 44px targets
- [x] 99 unit tests and 54 end-to-end checks passing

## Remaining-development checklist

Before commercial launch:
- [ ] Replace `support@eventtoolbox.example` and `VITE_SITE_URL` with real values
- [ ] Legal review of Privacy, Terms, Cookies, Refunds and Disclaimer (currently marked DRAFT), including statutory cancellation rights for digital content
- [ ] Decide VAT/sales-tax registration and configure Stripe Tax if needed
- [ ] Create live Stripe products/prices, webhook, and run a live test purchase, refund and duplicate-webhook test
- [ ] Independent accessibility audit (WCAG 2.2 AA) and screen-reader testing (NVDA, VoiceOver)
- [ ] Cross-browser testing on Safari/iOS and Firefox (automated tests ran in Chromium)
- [ ] Lighthouse/Core Web Vitals check on the deployed site
- [ ] Professional review of the document templates (event safety/compliance) and readiness checklist
- [ ] Consider a transactional email service (optional, may cost money) to email licence keys; today keys are shown once and can be downloaded

Roadmap (Phase Six):
- [ ] Expand from 20 to 50, 100 and 160 tools based on demand (the 2D Floor Plan Builder should use SVG; the registry, framework and exporters are ready for it)
- [ ] DOCX export (not implemented — PDF and printable HTML are provided)
- [ ] Translation architecture: UI strings are currently in English source; extract to a message catalogue (e.g. `src/i18n/`) when the first translation is commissioned
- [ ] Move FAQs/articles to a CMS if non-developers need to edit them

## Known limitations

- **Premium code copying:** browser-delivered code can be copied by a licensed user. The middleware guard prevents unlicensed downloads only.
- **No cross-device sync:** by design, projects stay on one browser unless exported/imported.
- **Founding-member limit:** checkout refuses new founding purchases once 100 qualifying licences exist. Concurrent checkouts started just before the limit could still complete and are honoured; the overshoot is bounded by how many checkout sessions are open at that moment.
- **Partial refunds** do not revoke access automatically (full refunds and disputes do); review partial refunds manually.
- **Licence key delivery** happens on the success page only. If a customer closes it without saving the key, they can still use premium in that browser (the session is set) and generate a new key from Membership, or ask support to reissue.
- **PDF accessibility:** jsPDF output is not tagged; the printable HTML export is the more accessible option.
- **Main bundle** (~138 KB gzip) includes all written content used for route metadata; it could be split further if needed.
- **Forecasts and estimates** are only as good as the assumptions entered; tools say so on every page.
- `npm run dev` does not run the Functions; use `npm run preview` for payments and licences.

## Costs and limits

At launch the stack can run with **£0 fixed monthly software cost** on Cloudflare's free tier: Pages (static hosting), Pages Functions/Workers (100,000 requests/day), D1 (5 GB storage, 5 million rows read/day, 100,000 rows written/day). Only `/api/*` and `/assets/premium/*` invoke Functions (`public/_routes.json`). Stripe charges per-transaction fees (and Stripe Tax fees if enabled). A custom domain costs its registration fee. Check current Cloudflare and Stripe pricing before launch, as limits change.
