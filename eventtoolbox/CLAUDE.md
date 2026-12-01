# EventToolbox — notes for Claude Code

This folder is a standalone project (separate from the SEN Cues app at the repo root). Read `README.md` first — it covers architecture, commands, deployment and checklists.

## Non-negotiables

- No paid AI APIs, no ticketing-platform APIs, no compulsory subscriptions. Generators use templates and conditional logic only.
- Event project data stays in the browser (IndexedDB). Do not send it to the server without an explicitly documented feature.
- Premium access is decided ONLY by the server (`/api/licence/status`, signed HttpOnly cookie checked against D1). Never grant premium from URLs, localStorage, JS flags or client prices. Premium tool components must live in `src/tools/premium/` so the middleware can gate their chunks.
- Only advertise tools whose registry status is `available`. Planned tools stay labelled as planned and are excluded from membership benefits.
- Calculators must never show NaN/Infinity/undefined; return `null`/`Maybe` and explain why.
- Legal/safety/compliance documents are editable starting points that need competent review — never claim compliance or safety.
- VAT/tax uses user-chosen rates and must not claim to determine obligations. Never auto-convert currencies.
- British English. No fabricated testimonials, statistics or customer numbers.

## Workflow

- `npm test` (Vitest) and `npm run build` must pass; run `tests/e2e/smoke.mjs` against `npm run preview` for UI changes.
- Prices: `shared/pricing.ts` (display) + Stripe Price IDs in env (charging).
- New tools: see README “Adding a new tool”.
