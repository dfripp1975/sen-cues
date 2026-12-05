#!/usr/bin/env node
/**
 * EventToolbox go-live setup.
 *
 *   npm run setup
 *
 * Does, in order (safe to re-run — existing resources are reused):
 *   1. Logs in to Cloudflare (opens your browser if needed)
 *   2. Creates the Cloudflare Pages project and the D1 database, applies migrations
 *   3. Creates the Stripe products, prices and webhook from shared/pricing.ts
 *   4. Generates SESSION_SECRET and ADMIN_TOKEN (kept in .setup-state.json, git-ignored)
 *   5. Writes .env and wrangler.toml, builds the site, uploads secrets and deploys
 *   6. Checks the live site reports payments as configured
 *
 * Run it first with a Stripe TEST key (sk_test_…). When testing is done,
 * run it again with your LIVE key (sk_live_…) to switch over.
 *
 * Test hooks: WRANGLER="<command>" replaces `npx wrangler`; STRIPE_API_BASE
 * replaces https://api.stripe.com; SETUP_SKIP_BUILD=1 skips `npm run build`;
 * SETUP_SKIP_CHECK=1 skips the final live check.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import readline from 'node:readline';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const STATE_FILE = join(ROOT, '.setup-state.json');
const STRIPE = process.env.STRIPE_API_BASE || 'https://api.stripe.com';
const WRANGLER = process.env.WRANGLER || 'npx wrangler';
const DB_NAME = 'eventtoolbox';
const WEBHOOK_EVENTS = ['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'charge.refunded', 'charge.dispute.created'];
const PLAN_IDS = ['event_pass', 'professional', 'founding', 'lifetime'];
const PRICE_ENV = { event_pass: 'STRIPE_PRICE_EVENT_PASS', professional: 'STRIPE_PRICE_PROFESSIONAL', founding: 'STRIPE_PRICE_FOUNDING', lifetime: 'STRIPE_PRICE_LIFETIME' };

// ------------------------------------------------------------------ output

const c = (n) => (s) => (process.stdout.isTTY ? `\x1b[${n}m${s}\x1b[0m` : s);
const bold = c(1), green = c(32), yellow = c(33), red = c(31), dim = c(2);
let stepNo = 0;
const step = (t) => console.log(`\n${bold(`[${++stepNo}] ${t}`)}`);
const ok = (t) => console.log(`  ${green('✓')} ${t}`);
const info = (t) => console.log(`  ${dim(t)}`);
const warn = (t) => console.log(`  ${yellow('!')} ${t}`);
function fail(t) {
  console.error(`\n${red('✗ ' + t)}\n`);
  process.exit(1);
}

// ------------------------------------------------------------------ input
// A line queue works for both an interactive terminal and piped answers.

const rl = readline.createInterface({ input: process.stdin, terminal: false });
const lines = [];
const waiters = [];
let closed = false;
rl.on('line', (l) => (waiters.length ? waiters.shift()(l) : lines.push(l)));
rl.on('close', () => {
  closed = true;
  while (waiters.length) waiters.shift()(null);
});
async function ask(question, { def = '', validate, secret = false } = {}) {
  for (;;) {
    process.stdout.write(`  ${question}${def ? dim(` [${def}]`) : ''}: `);
    const raw = lines.length ? lines.shift() : closed ? null : await new Promise((r) => waiters.push(r));
    if (raw === null) fail('Input ended before setup finished.');
    if (!process.stdin.isTTY) process.stdout.write(secret ? '********\n' : `${raw}\n`);
    const v = raw.trim() || def;
    const err = validate?.(v);
    if (!err) return v;
    console.log(`    ${red(err)}`);
  }
}
const yes = async (q, def = 'y') => /^y/i.test(await ask(`${q} (y/n)`, { def }));

// ------------------------------------------------------------------ helpers

function run(cmd, args, { input, inherit = false, allowFail = false } = {}) {
  const parts = cmd.split(' ');
  const r = spawnSync(parts[0], [...parts.slice(1), ...args], {
    cwd: ROOT,
    input,
    encoding: 'utf8',
    stdio: inherit ? 'inherit' : ['pipe', 'pipe', 'pipe'],
    shell: process.platform === 'win32',
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false' },
  });
  const out = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  if (r.status !== 0 && !allowFail) {
    console.error(out);
    fail(`Command failed: ${cmd} ${args.join(' ')}`);
  }
  return { ok: r.status === 0, out };
}
const wrangler = (args, opts) => run(WRANGLER, args, opts);

function loadState() {
  try {
    return JSON.parse(readFileSync(STATE_FILE, 'utf8'));
  } catch {
    return {};
  }
}
function saveState(s) {
  writeFileSync(STATE_FILE, JSON.stringify(s, null, 2) + '\n', { mode: 0o600 });
}
const secret = () => randomBytes(32).toString('base64url');

/** Read plan names and prices from shared/pricing.ts so Stripe always matches the website. */
export function readPlans(src = readFileSync(join(ROOT, 'shared', 'pricing.ts'), 'utf8')) {
  return PLAN_IDS.map((id) => {
    const m = src.match(new RegExp(`\\n  ${id}: \\{[\\s\\S]*?name: '([^']+)'[\\s\\S]*?amountMinor: (\\d+)`));
    if (!m) throw new Error(`Could not read plan "${id}" from shared/pricing.ts`);
    return { id, name: m[1], amount: Number(m[2]) };
  });
}

// ------------------------------------------------------------------ stripe

async function stripe(key, method, path, params) {
  const body = params ? new URLSearchParams(params).toString() : undefined;
  const res = await fetch(STRIPE + path, {
    method,
    headers: { Authorization: `Bearer ${key}`, 'Stripe-Version': '2024-06-20', ...(body ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
    body,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `Stripe ${method} ${path} failed (${res.status})`);
  return data;
}

export async function ensurePrices(key, plans) {
  const out = {};
  const products = (await stripe(key, 'GET', '/v1/products?limit=100&active=true')).data ?? [];
  for (const p of plans) {
    // The lookup key includes the amount, so changing a price in pricing.ts creates a new Stripe Price.
    const lookup = `etb_${p.id}_${p.amount}_gbp`;
    const found = (await stripe(key, 'GET', `/v1/prices?active=true&lookup_keys[]=${encodeURIComponent(lookup)}`)).data?.[0];
    if (found) {
      out[p.id] = found.id;
      ok(`${p.name} £${(p.amount / 100).toFixed(2)} — existing price ${found.id}`);
      continue;
    }
    let product = products.find((x) => x.metadata?.etb_plan === p.id);
    if (!product) product = await stripe(key, 'POST', '/v1/products', { name: `EventToolbox ${p.name}`, 'metadata[etb_plan]': p.id });
    const price = await stripe(key, 'POST', '/v1/prices', {
      product: product.id,
      unit_amount: String(p.amount),
      currency: 'gbp',
      lookup_key: lookup,
      tax_behavior: 'inclusive', // the price on the website is the price the customer pays
      'metadata[etb_plan]': p.id,
    });
    out[p.id] = price.id;
    ok(`${p.name} £${(p.amount / 100).toFixed(2)} — created ${price.id}`);
  }
  return out;
}

export async function ensureWebhook(key, url, canReplace) {
  const list = (await stripe(key, 'GET', '/v1/webhook_endpoints?limit=100')).data ?? [];
  const existing = list.filter((w) => w.url === url);
  if (existing.length) {
    // Stripe only reveals a signing secret when the endpoint is created.
    if (!(await canReplace())) return null;
    for (const w of existing) await stripe(key, 'DELETE', `/v1/webhook_endpoints/${w.id}`);
  }
  const params = { url, description: 'EventToolbox licences', api_version: '2024-06-20' };
  WEBHOOK_EVENTS.forEach((e, i) => (params[`enabled_events[${i}]`] = e));
  const w = await stripe(key, 'POST', '/v1/webhook_endpoints', params);
  return w.secret;
}

// ------------------------------------------------------------------ files

/** Set the D1 database id and replace the [vars] table, leaving everything else as it is. */
export function updateWrangler(toml, { databaseId, vars }) {
  const out = [];
  let inVars = false;
  let wroteVars = false;
  const varsBlock = ['[vars]', ...Object.entries(vars).map(([k, v]) => `${k} = ${JSON.stringify(v)}`)];
  for (const line of toml.replace(/database_id = "[^"]*"/, `database_id = "${databaseId}"`).split('\n')) {
    if (/^\s*\[vars\]\s*$/.test(line)) {
      inVars = true;
      out.push(...varsBlock);
      wroteVars = true;
      continue;
    }
    if (inVars && /^\s*\[/.test(line)) {
      inVars = false;
      out.push('');
    }
    if (!inVars) out.push(line);
  }
  if (!wroteVars) out.push('', ...varsBlock);
  return out.join('\n').replace(/\n{3,}/g, '\n\n').replace(/\n*$/, '\n');
}

// ------------------------------------------------------------------ main

async function main() {
  console.log(bold('\nEventToolbox — go-live setup'));
  console.log(dim('Safe to re-run. Use a Stripe TEST key first, then re-run with your LIVE key.'));
  const [major] = process.versions.node.split('.').map(Number);
  if (major < 20) fail(`Node 20 or newer is required (you have ${process.versions.node}).`);
  const state = loadState();

  step('Your details');
  const project = await ask('Cloudflare Pages project name', { def: state.project || 'eventtoolbox', validate: (v) => (/^[a-z0-9][a-z0-9-]{0,56}$/.test(v) ? null : 'Use lower-case letters, numbers and hyphens.') });
  const domainRaw = await ask('Your domain, e.g. www.example.com (leave blank to use the free pages.dev address for now)', { def: state.domain || '' });
  const domain = domainRaw.replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase();
  if (domain && !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) fail(`"${domainRaw}" doesn't look like a domain.`);
  const email = await ask('Support email address customers can write to', { def: state.email || '', validate: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? null : 'Enter a valid email address.') });
  const company = await ask('Company or trading name', { def: state.company || 'EventToolbox' });
  const stripeKey = await ask('Stripe secret key (sk_test_… or sk_live_…)', { secret: true, validate: (v) => (/^sk_(test|live)_[A-Za-z0-9]+$/.test(v) ? null : 'Paste the full secret key from Stripe → Developers → API keys.') });
  const live = stripeKey.startsWith('sk_live_');
  const tax = await yes('Use Stripe Tax to calculate VAT/sales tax at checkout? (set it up in Stripe first)', state.tax ? 'y' : 'n');
  if (live && !(await yes(red('This is a LIVE key — real payments will be taken. Continue?'), 'n'))) fail('Stopped. Nothing was changed.');
  Object.assign(state, { project, domain, email, company, tax });
  saveState(state);

  step('Cloudflare login');
  let who = wrangler(['whoami'], { allowFail: true });
  if (!who.ok || /not authenticated|You are not logged in/i.test(who.out)) {
    info('Opening your browser to log in to Cloudflare…');
    wrangler(['login'], { inherit: true });
    who = wrangler(['whoami'], { allowFail: true });
    if (!who.ok || /not authenticated|not logged in/i.test(who.out)) fail('Cloudflare login did not complete.');
  }
  ok('Logged in to Cloudflare');

  step('Cloudflare Pages project');
  let list = wrangler(['pages', 'project', 'list'], { allowFail: true }).out;
  const projectRow = list.split('\n').find((l) => new RegExp(`(^|[│|\\s])${project}([│|\\s]|$)`).test(l));
  let pagesUrl = projectRow?.match(/([a-z0-9-]+\.pages\.dev)/)?.[1];
  if (!projectRow) {
    const created = wrangler(['pages', 'project', 'create', project, '--production-branch', 'main']).out;
    pagesUrl = created.match(/([a-z0-9-]+\.pages\.dev)/)?.[1];
    ok(`Created project "${project}"`);
  } else ok(`Using existing project "${project}"`);
  pagesUrl = `https://${pagesUrl || `${project}.pages.dev`}`;
  const siteUrl = domain ? `https://${domain}` : pagesUrl;
  info(`Free address: ${pagesUrl}`);
  info(`Site address: ${siteUrl}`);

  step('D1 licence database');
  let dbs = [];
  const dl = wrangler(['d1', 'list', '--json'], { allowFail: true });
  try {
    dbs = JSON.parse(dl.out.slice(dl.out.indexOf('[')));
  } catch {
    dbs = [];
  }
  let databaseId = dbs.find((d) => d.name === DB_NAME)?.uuid;
  if (!databaseId) {
    const out = wrangler(['d1', 'create', DB_NAME]).out;
    databaseId = out.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/)?.[0];
    if (!databaseId) fail('Could not read the new database id from Wrangler output.');
    ok(`Created database ${databaseId}`);
  } else ok(`Using existing database ${databaseId}`);

  step('Stripe products, prices and webhook');
  let account;
  try {
    account = await stripe(stripeKey, 'GET', '/v1/account');
  } catch (e) {
    fail(`Stripe rejected the key: ${e.message}`);
  }
  ok(`Stripe account ${account.settings?.dashboard?.display_name || account.id} (${live ? 'LIVE' : 'test'} mode)`);
  if (live && account.charges_enabled === false) fail('This Stripe account cannot take payments yet. Finish activation in the Stripe dashboard, then re-run.');
  const prices = await ensurePrices(stripeKey, readPlans());
  // Webhooks go to the pages.dev address, which always reaches this project even before your domain is connected.
  const webhookUrl = `${pagesUrl}/api/stripe-webhook`;
  const mode = live ? 'live' : 'test';
  const whsec = await ensureWebhook(stripeKey, webhookUrl, async () => {
    if (state[`webhookSet_${mode}`] && !(await yes(`A ${mode} webhook already exists for ${webhookUrl}. Replace it? (only needed if its secret was lost)`, 'n'))) return false;
    return true;
  });
  if (whsec) ok(`Webhook → ${webhookUrl}`);
  else ok('Keeping the existing webhook and its secret in Cloudflare');

  step('Configuration files');
  state.sessionSecret ||= secret();
  state.adminToken ||= secret();
  state[`webhookSet_${mode}`] = true;
  saveState(state);
  const vars = { ENVIRONMENT: 'production', SITE_URL: siteUrl, STRIPE_AUTOMATIC_TAX: tax ? 'true' : 'false' };
  for (const p of PLAN_IDS) vars[PRICE_ENV[p]] = prices[p];
  const tomlPath = join(ROOT, 'wrangler.toml');
  writeFileSync(tomlPath, updateWrangler(readFileSync(tomlPath, 'utf8'), { databaseId, vars }));
  ok('wrangler.toml — database id, site URL and Stripe price ids');
  writeFileSync(join(ROOT, '.env'), `VITE_SITE_URL=${siteUrl}\nVITE_SUPPORT_EMAIL=${email}\nVITE_COMPANY_NAME=${company}\n`);
  ok('.env — site URL, support email, company name');
  if (!existsSync(join(ROOT, '.dev.vars'))) {
    writeFileSync(join(ROOT, '.dev.vars'), `ENVIRONMENT=development\nSITE_URL=http://localhost:8788\nSESSION_SECRET=${secret()}\nALLOW_DEV_UNLOCK=true\n`);
    ok('.dev.vars — local development settings (separate secret from production)');
  }

  step('Database tables');
  wrangler(['d1', 'migrations', 'apply', DB_NAME, '--remote'], { input: 'y\n' });
  ok('Migrations applied');

  step('Build');
  if (process.env.SETUP_SKIP_BUILD) info('Skipped (SETUP_SKIP_BUILD)');
  else {
    if (!existsSync(join(ROOT, 'node_modules'))) run('npm', ['install'], { inherit: true });
    run('npm', ['run', 'build'], { inherit: true });
    ok('Site built');
  }

  step('Secrets');
  const secrets = { SESSION_SECRET: state.sessionSecret, ADMIN_TOKEN: state.adminToken, STRIPE_SECRET_KEY: stripeKey, ...(whsec ? { STRIPE_WEBHOOK_SECRET: whsec } : {}) };
  for (const [name, value] of Object.entries(secrets)) {
    wrangler(['pages', 'secret', 'put', name, '--project-name', project], { input: value + '\n' });
    ok(name);
  }

  step('Deploy');
  wrangler(['pages', 'deploy', 'dist', '--project-name', project, '--branch', 'main', '--commit-dirty=true'], { inherit: true });

  step('Check');
  let cfg = null;
  if (process.env.SETUP_SKIP_CHECK) cfg = { paymentsConfigured: true, environment: 'production' };
  for (let i = 0; i < 12 && !cfg?.paymentsConfigured; i++) {
    try {
      cfg = await (await fetch(`${pagesUrl}/api/config`)).json();
    } catch {
      cfg = null;
    }
    if (!cfg?.paymentsConfigured) await new Promise((r) => setTimeout(r, 5000));
  }
  if (cfg?.paymentsConfigured && cfg.environment === 'production') ok(`${pagesUrl} is live with payments ${live ? 'in LIVE mode' : 'in TEST mode'}`);
  else warn(`Couldn't confirm yet — open ${pagesUrl}/api/config in a minute; it should say "paymentsConfigured":true.`);

  console.log(`\n${bold(green('Done.'))}\n`);
  console.log(bold('Keep this admin token somewhere safe (password manager) — it is for licence recovery:'));
  console.log(`  ${state.adminToken}`);
  console.log(dim(`  It is also stored in ${STATE_FILE} (git-ignored). Don't share or commit that file.\n`));
  console.log(bold('What is left:'));
  let n = 1;
  if (domain) console.log(`  ${n++}. Cloudflare dashboard → Workers & Pages → ${project} → Custom domains → add ${domain}`);
  if (!live) {
    console.log(`  ${n++}. Test: buy a plan at ${siteUrl}/pricing with card 4242 4242 4242 4242, then refund it in Stripe and check access ends.`);
    console.log(`  ${n++}. When happy: run ${bold('npm run setup')} again with your sk_live_ key.`);
  } else console.log(`  ${n++}. Make one real purchase of the cheapest plan, check the key works, then refund yourself.`);
  console.log(`  ${n++}. Have the legal pages (src/content/legal.ts) reviewed and remove the DRAFT line, then re-run to redeploy.`);
  rl.close();
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => fail(e?.message || String(e)));
}
