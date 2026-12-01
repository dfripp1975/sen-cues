/**
 * End-to-end smoke test against `wrangler pages dev dist` (npm run preview).
 * Usage: BASE_URL=http://localhost:8788 node tests/e2e/smoke.mjs
 * Requires the local D1 migration and .dev.vars with ALLOW_DEV_UNLOCK=true.
 */
import { createRequire } from 'node:module';
// Resolve Playwright from the project or a global install (npm i -D playwright to add it to the project).
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync } from 'node:fs';

const BASE = process.env.BASE_URL || 'http://localhost:8788';
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1366, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' && !/403|Failed to load resource/.test(m.text())) errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));

const visible = (loc) => loc.first().waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false);
const mainHas = (t) => page.locator('main').getByText(t).first().waitFor({ timeout: 8000 }).then(() => true, () => false);

async function download(trigger) {
  const [d] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), trigger()]);
  const path = await d.path();
  return { name: d.suggestedFilename(), buf: readFileSync(path) };
}

try {
  // 1. Homepage
  await page.goto(BASE + '/');
  check('homepage hero', await page.getByRole('heading', { name: 'Everything You Need to Deliver Better Events.' }).isVisible());
  await page.getByRole('combobox').first().fill('break');
  check('instant search suggestions', await page.getByRole('option', { name: /Break-Even Calculator/ }).isVisible());

  // 2. Profit calculator with the specification worked example
  await page.goto(BASE + '/tools/event-profit-calculator');
  await page.waitForSelector('text=Attendance & tickets');
  const fill = async (label, v) => { const f = page.getByLabel(label, { exact: true }); await f.fill(''); await f.fill(String(v)); };
  await fill('Event capacity', 200);
  await fill('Expected attendance', 100);
  await fill('Ticket price', 25);
  await fill('Other fixed expenses', 2000);
  await fill('Variable cost per attendee', 5);
  const statText = async (label) => (await page.locator('div.rounded-xl', { has: page.getByText(label, { exact: true }) }).first().innerText());
  const profit = await statText('Projected profit (expected)');
  check('spec example profit £2,000 / 40%', profit.includes('£2,000.00') && profit.includes('40%'), profit.replace(/\n/g, ' '));
  const be = await statText('Break-even paid tickets');
  check('spec example break-even 100', /\b100\b/.test(be), be.replace(/\n/g, ' '));
  check('no NaN/undefined on page', !/NaN|undefined|Infinity/.test(await page.locator('main').innerText()));
  await fill('Complimentary tickets', 250);
  check('validation: comps above capacity', await page.getByText('Complimentary tickets cannot exceed event capacity.').first().isVisible());
  await page.getByRole('button', { name: 'Load example' }).click();
  const csv = await download(async () => { await page.getByRole('button', { name: 'Export' }).click(); await page.getByRole('menuitem', { name: 'CSV (.csv)' }).click(); });
  check('CSV export', csv.name.endsWith('.csv') && csv.buf.toString().includes('Projected profit'), csv.name);
  const xlsx = await download(async () => { await page.getByRole('button', { name: 'Export' }).click(); await page.getByRole('menuitem', { name: 'Excel (.xlsx)' }).click(); });
  check('Excel export is a valid zip', xlsx.buf.slice(0, 2).toString() === 'PK' && xlsx.buf.length > 4000, `${xlsx.buf.length} bytes`);
  const pdf = await download(async () => { await page.getByRole('button', { name: 'Export' }).click(); await page.getByRole('menuitem', { name: 'PDF report' }).click(); });
  check('PDF export', pdf.buf.slice(0, 5).toString() === '%PDF-' && pdf.buf.length > 3000, `${pdf.buf.length} bytes`);

  // 3. Every free tool loads and its example produces results without NaN
  for (const slug of ['break-even-calculator', 'ticket-pricing-calculator', 'event-roi-calculator', 'booking-fee-calculator', 'catering-cost-calculator', 'staffing-cost-calculator', 'attendance-estimator', 'event-countdown-calculator', 'event-readiness-checker']) {
    await page.goto(`${BASE}/tools/${slug}`);
    await page.getByRole('button', { name: 'Load example' }).click();
    await page.waitForTimeout(300);
    const text = await page.locator('main').innerText();
    check(`free tool ${slug}`, !/NaN|undefined|Infinity|This tool could not load/.test(text));
  }

  // 4. Premium gate, then dev unlock (development only)
  await page.goto(BASE + '/tools/event-budget-planner');
  check('premium gate shown without licence', await visible(page.getByRole('heading', { name: /Unlock the Advanced Event Budget Planner/ })));
  // 5. Create an event
  await page.goto(BASE + '/app/events/new');
  await page.getByLabel('Event name').fill('E2E Test Gala');
  await page.getByLabel('Start date').fill('2027-03-20');
  await page.getByLabel('Maximum capacity').fill('300');
  await page.getByLabel('Expected attendance').fill('240');
  await page.getByLabel('Ticket price').fill('40');
  await page.getByLabel('Event budget').fill('6000');
  await page.getByRole('button', { name: 'Create event' }).click();
  await page.waitForURL(/\/app\/events\/evt_/);
  const eventUrl = page.url();
  check('event overview shows expected revenue £9,600', await mainHas('£9,600.00'));
  check('event overview projected profit £3,600', await mainHas('£3,600.00'));
  for (const tab of ['Finance', 'Ticket Sales', 'Planning', 'Marketing', 'Venue', 'Documents', 'Attendees', 'Catering', 'Operations', 'Reports']) {
    await page.getByRole('tab', { name: tab }).click();
    check(`workspace tab ${tab}`, (await page.getByRole('tabpanel').innerText()).length > 20);
  }
  // shared data: ticket price change updates forecast
  await page.goto(eventUrl + '/edit');
  await page.getByLabel('Ticket price').fill('50');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.waitForURL(eventUrl);
  check('ticket price change updates revenue to £12,000', await mainHas('£12,000.00'));

  await page.goto(BASE + '/app/membership');
  await page.getByRole('button', { name: 'Unlock (development only)' }).click();
  await page.waitForSelector('text=Premium active');
  check('dev licence via server session', true);
  const id = eventUrl.split('/').pop();
  await page.goto(`${BASE}/app/tools/event-budget-planner?event=${id}`);
  await page.getByRole('button', { name: 'Load example' }).click();
  check('premium budget planner loads', await page.getByText('Budget lines (8)').isVisible());
  await page.getByRole('button', { name: 'Save to event' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
  await page.waitForSelector('text=Saved to');
  const bx = await download(async () => { await page.getByRole('button', { name: 'Export' }).click(); await page.getByRole('menuitem', { name: 'Excel (.xlsx)' }).click(); });
  check('budget Excel export', bx.buf.slice(0, 2).toString() === 'PK');

  for (const slug of ['ticket-sales-forecasting', 'event-cash-flow-planner', 'event-timeline-generator', 'event-marketing-campaign-builder', 'event-run-sheet-generator', 'event-management-plan', 'complete-event-document-pack', 'post-event-report-generator', 'event-project-planner']) {
    await page.goto(`${BASE}/app/tools/${slug}?event=${id}`);
    await page.getByRole('button', { name: 'Load example' }).click();
    await page.waitForTimeout(300);
    const text = await page.locator('main').innerText();
    check(`premium tool ${slug}`, !/NaN|undefined|Infinity|This tool could not load/.test(text));
  }
  await page.goto(`${BASE}/app/tools/complete-event-document-pack?event=${id}`);
  const pack = await download(() => page.getByRole('button', { name: /Download complete pack/ }).click());
  check('document pack PDF', pack.buf.slice(0, 5).toString() === '%PDF-' && pack.buf.length > 10000, `${pack.buf.length} bytes`);

  // 6. Backup, delete, restore
  await page.goto(BASE + '/app/backup');
  const bk = await download(() => page.getByRole('button', { name: /Export all projects/ }).click());
  const json = JSON.parse(bk.buf.toString());
  check('backup JSON', json.format === 'eventtoolbox-backup' && json.projects.some((p) => p.name === 'E2E Test Gala' && p.budgetItems.length === 8));
  await page.goto(eventUrl);
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete permanently' }).click();
  await page.waitForURL(BASE + '/app/events');
  await page.goto(BASE + '/app/backup');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Choose backup file' }).click()]);
  await chooser.setFiles({ name: 'b.json', mimeType: 'application/json', buffer: bk.buf });
  await page.getByRole('dialog').getByRole('button', { name: 'Import' }).click();
  await page.waitForSelector('text=Imported 1 project(s)');
  check('restore from backup', true);
  const [ch2] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Choose backup file' }).click()]);
  await ch2.setFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{oops') });
  check('corrupted import rejected', await visible(page.getByText(/not valid JSON/)));

  // 7. Mobile layout: no horizontal scroll
  const m = await browser.newContext({ viewport: { width: 375, height: 800 } });
  const mp = await m.newPage();
  for (const u of ['/', '/tools/event-profit-calculator', '/pricing', '/app']) {
    await mp.goto(BASE + u);
    await mp.waitForTimeout(400);
    const over = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`mobile no horizontal scroll ${u}`, over <= 1, `${over}px`);
  }
  await m.close();

  // 8. Links on homepage resolve
  await page.goto(BASE + '/');
  const hrefs = [...new Set(await page.$$eval('a[href^="/"]', (as) => as.map((a) => a.getAttribute('href'))))];
  let bad = [];
  for (const h of hrefs) { const r = await page.request.get(BASE + h); if (r.status() >= 400) bad.push(`${h} ${r.status()}`); }
  check(`all ${hrefs.length} homepage links resolve`, bad.length === 0, bad.join(', '));

  check('no console/page errors (incl. CSP)', errors.length === 0, errors.slice(0, 3).join(' | '));
} catch (e) {
  check('unexpected exception', false, String(e).slice(0, 500));
} finally {
  await browser.close();
}
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
