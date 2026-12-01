import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Mail, Download, FileSpreadsheet, FileText, ListChecks, Search } from 'lucide-react';
import { Breadcrumbs, RichText, TextArea, TextField, SelectField } from '@/components/ui';
import { PricingCards } from '@/components/PricingCards';
import { FAQS } from '@/content/faq';
import { HELP } from '@/content/help';
import { ARTICLES } from '@/content/articles';
import { LEGAL, ACCESSIBILITY, LegalPage } from '@/content/legal';
import type { Article } from '@/content/richtext';
import { toolById, AVAILABLE_TOOLS } from '@/registry/tools';
import { SITE } from '@/config/site';
import { PLANS, PlanId, formatPlanPrice } from '@shared/pricing';
import { NotFound } from './NotFound';
import { exportCsv, exportPdf, exportXlsx } from '@/lib/export/exporters';
import { DEFAULT_BUDGET_CATEGORIES } from '@/engines/budget';
import { READINESS_ITEMS } from '@/engines/readiness';
import { TIMELINE_TEMPLATE } from '@/engines/timeline';
import { downloadDocHtml } from '@/documents/render';
import { accessibilityChecklist, incidentReport, DEFAULT_ANSWERS } from '@/documents/templates';

function Page({ title, crumbs, children, intro }: { title: string; crumbs?: { label: string; to?: string }[]; children: React.ReactNode; intro?: string }) {
  return (
    <div className="container-x py-10">
      <Breadcrumbs items={crumbs ?? [{ label: 'Home', to: '/' }, { label: title }]} />
      <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">{title}</h1>
      {intro && <p className="mt-3 max-w-3xl text-lg text-slate-700">{intro}</p>}
      <div className="mt-8">{children}</div>
    </div>
  );
}

export function PricingPage() {
  const rows: [string, ...(string | boolean)[]][] = [
    ['Ten free calculators', true, true, true, true],
    ['Ten premium planners and document tools', false, true, true, true],
    ['Document generation and document pack', false, true, true, true],
    ['PDF, Excel and CSV exports', 'Basic', true, true, true],
    ['Multiple event projects', true, true, true, true],
    ['Access period', 'Unlimited', '30 days', '12 months', 'Lifetime of core product'],
    ['Renewal', '—', 'None', 'Manual', 'None'],
  ];
  return (
    <Page title="Pricing" intro="Start with ten free tools. Upgrade with a one-off payment when you need premium planners, documents and reports.">
      <PricingCards />
      <h2 className="mt-14 text-2xl font-bold">Compare plans</h2>
      <div className="mt-4 overflow-x-auto"><table className="table-etb min-w-[640px] bg-white"><thead><tr><th>Feature</th><th>Free</th><th>Event Pass</th><th>Professional</th><th>Lifetime options</th></tr></thead>
        <tbody>{rows.map(([f, ...v]) => <tr key={f}><td>{f}</td>{v.map((x, i) => <td key={i}>{x === true ? '✓' : x === false ? '—' : x}</td>)}</tr>)}</tbody></table></div>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <section className="card p-6"><h2 className="text-lg font-bold">What “lifetime” means</h2><p className="mt-2 text-sm text-slate-700">Founding Member and Standard Lifetime memberships give access to the core EventToolbox utility product for its operational lifetime: the calculators, planners and document tools, including new core utilities as they are released. They do not include separately priced future services with their own infrastructure costs. See the <Link to="/legal/terms">Terms</Link>.</p></section>
        <section className="card p-6"><h2 className="text-lg font-bold">How payment and access work</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700"><li>Payments are processed by Stripe. We never see your card details.</li><li>After payment you receive a licence key to activate premium on any device.</li><li>No automatic renewals. Event Pass ends after 30 days; Professional after 12 months.</li><li>Applicable taxes are shown at checkout before you pay.</li></ul></section>
      </div>
    </Page>
  );
}

export function HowItWorksPage() {
  return (
    <Page title="How it works" intro="EventToolbox is a toolbox, not a platform you have to move your event into. Use it alongside whatever ticketing service you already use.">
      <div className="grid gap-6 lg:grid-cols-3">
        {[['1. Choose an event tool', 'Search for a calculator, planner or document generator, or browse the ten categories. Free tools open instantly.'], ['2. Enter your event information', 'Type your own figures, load the worked example, or create an event project so details like ticket price and capacity fill in automatically.'], ['3. Calculate, plan, save or download', 'Results update as you type. Save to your event, print, or export PDF, Excel and CSV files.']].map(([t, d]) => <section key={t} className="card p-6"><h2 className="text-lg font-bold">{t}</h2><p className="mt-2 text-sm text-slate-700">{d}</p></section>)}
      </div>
      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <section className="card p-6"><h2 className="text-lg font-bold">Event projects</h2><p className="mt-2 text-sm text-slate-700">Create a project for each event. Your budget, tasks, run-sheet, ticket sales and documents live together, and the event dashboard shows days to go, projected profit, break-even, budget use, planning progress and upcoming deadlines.</p><Link to="/app/events/new" className="btn-dark mt-4">Create an event</Link></section>
        <section className="card p-6"><h2 className="text-lg font-bold">Where your data lives</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700"><li>Projects are stored in your browser on this device.</li><li>They do not sync automatically between devices — export and import a backup to move them.</li><li>Clearing browser data can remove saved projects, so back up regularly.</li><li>Exported files may contain confidential event information — store them securely.</li></ul></section>
      </div>
    </Page>
  );
}

export function AboutPage() {
  return (
    <Page title="About EventToolbox" intro="Practical, affordable tools for the people who make events happen.">
      <div className="prose-etb max-w-3xl">
        <p>Most event organisers juggle spreadsheets, templates and back-of-envelope sums alongside their ticketing platform. Big event management suites can do everything — but they are often expensive, complex and built for large teams.</p>
        <p>EventToolbox takes a different approach. It is a paid utility website: a library of focused tools that each do one job well — work out your break-even, plan your budget, build your run-sheet, generate your event documents. You keep using the ticketing provider you already like.</p>
        <h2>What we believe</h2>
        <ul><li><strong>Transparent maths.</strong> Every calculator explains its method and assumptions.</li><li><strong>Your data is yours.</strong> Event projects stay on your device.</li><li><strong>Fair pricing.</strong> One-off payments, no automatic renewals, and ten tools free for everyone.</li><li><strong>Honesty.</strong> We only advertise tools that are available, and templates are clearly labelled as starting points that need review.</li></ul>
        <h2>Where we are going</h2>
        <p>The roadmap covers {160} tools across ten categories. We are building them in stages and prioritising what organisers ask for. <Link to="/contact">Tell us what would help you most</Link>.</p>
      </div>
    </Page>
  );
}

export function FaqPage() {
  return (
    <Page title="Frequently asked questions">
      <div className="max-w-3xl divide-y divide-slate-200">{FAQS.map((f) => <details key={f.q} className="py-4"><summary className="cursor-pointer font-semibold">{f.q}</summary><p className="mt-2 text-slate-700">{f.a}</p></details>)}</div>
    </Page>
  );
}

export function ContactPage() {
  const [topic, setTopic] = useState('General question');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const href = `mailto:${SITE.supportEmail}?subject=${encodeURIComponent(`[EventToolbox] ${topic}`)}&body=${encodeURIComponent(`${message}\n\n${name ? '— ' + name : ''}`)}`;
  return (
    <Page title="Contact us" intro="We read every message. For licence questions, include your purchase email and the last four characters of your key.">
      <div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
        <form className="card space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); window.location.href = href; }}>
          <SelectField label="Topic" value={topic} onChange={setTopic} options={['General question', 'Licence or purchase', 'Refund request', 'Bug report', 'Tool suggestion', 'Accessibility'].map((v) => ({ value: v, label: v }))} />
          <TextField label="Your name (optional)" value={name} onChange={setName} autoComplete="name" />
          <TextArea label="Message" rows={6} value={message} onChange={setMessage} hint="Please don’t include card details, full licence keys or attendee personal data." />
          <button className="btn-dark" type="submit"><Mail size={16} /> Open in my email app</button>
          <p className="text-xs text-slate">This opens your email app with the message ready to send. Nothing is sent from this page.</p>
        </form>
        <aside className="space-y-4">
          <section className="card p-6"><h2 className="font-bold">Email</h2><p className="mt-1"><a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a></p></section>
          <section className="card p-6"><h2 className="font-bold">Quick answers</h2><ul className="mt-2 space-y-1 text-sm"><li><Link to="/help/restoring-licence">Restoring a licence</Link></li><li><Link to="/help/backing-up">Backing up projects</Link></li><li><Link to="/legal/refunds">Refund policy</Link></li><li><Link to="/faq">All FAQs</Link></li></ul></section>
        </aside>
      </div>
    </Page>
  );
}

function ArticleList({ items, base }: { items: Article[]; base: string }) {
  return <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{items.map((a) => <Link key={a.slug} to={`${base}/${a.slug}`} className="card flex flex-col p-5 no-underline hover:shadow-lift"><h2 className="font-semibold text-ink">{a.title}</h2><p className="mt-1 flex-1 text-sm text-slate">{a.description}</p><p className="mt-3 text-xs text-slate">{a.readMinutes} min read</p></Link>)}</div>;
}

function ArticleView({ a, section, base }: { a: Article; section: string; base: string }) {
  const tools = a.tools.map(toolById).filter(Boolean);
  return (
    <Page title={a.title} crumbs={[{ label: 'Home', to: '/' }, { label: section, to: base }, { label: a.title }]} intro={a.description}>
      <div className="grid gap-8 lg:grid-cols-[3fr_1fr]">
        <article className="card p-6 sm:p-8"><RichText sections={a.sections} /></article>
        <aside className="space-y-4">
          {tools.length > 0 && <section className="card p-5"><h2 className="font-bold">Tools for this</h2><ul className="mt-2 space-y-2">{tools.map((t) => <li key={t!.id}><Link to={`/tools/${t!.slug}`} className="text-sm font-medium">{t!.name} →</Link></li>)}</ul></section>}
          <section className="rounded-2xl bg-midnight p-5 text-white"><h2 className="font-bold text-white">Go further with premium</h2><p className="mt-1 text-sm text-slate-300">Budgets, run-sheets, timelines and document packs.</p><Link to="/pricing" className="btn-primary mt-3 w-full">See pricing</Link></section>
        </aside>
      </div>
    </Page>
  );
}

export function HelpCentrePage() {
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? HELP.filter((h) => (h.title + ' ' + h.description + ' ' + h.sections.flatMap((s) => [s.h ?? '', ...s.body]).join(' ')).toLowerCase().includes(t)) : HELP;
  }, [q]);
  return (
    <Page title="Help Centre" intro="Guides to every part of EventToolbox.">
      <div className="relative mb-8 max-w-xl"><Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate" aria-hidden="true" /><label htmlFor="help-q" className="sr-only">Search help</label><input id="help-q" className="input pl-10" placeholder="Search help articles" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <p className="sr-only" role="status">{list.length} articles</p>
      <ArticleList items={list} base="/help" />
      {!list.length && <p className="text-slate-700">No help articles match. <Link to="/contact">Contact us</Link> and we’ll help.</p>}
    </Page>
  );
}
export function HelpArticlePage() {
  const { slug } = useParams();
  const a = HELP.find((h) => h.slug === slug);
  return a ? <ArticleView a={a} section="Help Centre" base="/help" /> : <NotFound />;
}
export function BlogPage() {
  return <Page title="Blog" intro="Practical guides for event organisers."><ArticleList items={ARTICLES} base="/blog" /></Page>;
}
export function BlogArticlePage() {
  const { slug } = useParams();
  const a = ARTICLES.find((h) => h.slug === slug);
  return a ? <ArticleView a={a} section="Blog" base="/blog" /> : <NotFound />;
}

export function ResourcesPage() {
  return (
    <Page title="Event planning resources" intro="Guides, templates, checklists and tools to help you plan better events.">
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-6"><FileText className="text-turquoise-ink" aria-hidden="true" /><h2 className="mt-3 font-bold">Guides</h2><ul className="mt-2 space-y-1 text-sm">{ARTICLES.map((a) => <li key={a.slug}><Link to={`/blog/${a.slug}`}>{a.title}</Link></li>)}</ul></section>
        <section className="card p-6"><Download className="text-turquoise-ink" aria-hidden="true" /><h2 className="mt-3 font-bold">Free templates</h2><p className="mt-2 text-sm text-slate-700">Budget, run-sheet, timeline, readiness checklist, accessibility checklist and incident form.</p><Link to="/templates" className="btn-dark mt-4">Download templates</Link></section>
        <section className="card p-6"><ListChecks className="text-turquoise-ink" aria-hidden="true" /><h2 className="mt-3 font-bold">Free tools</h2><ul className="mt-2 space-y-1 text-sm">{AVAILABLE_TOOLS.filter((t) => t.access === 'free').map((t) => <li key={t.id}><Link to={`/tools/${t.slug}`}>{t.name}</Link></li>)}</ul></section>
      </div>
    </Page>
  );
}

export function TemplatesPage() {
  const meta = { toolId: 'templates' };
  const budget = () => ({ title: 'Event Budget Template', summary: [['How to use', 'Fill in estimates, then actual costs and payments as they happen.'] as [string, string]], tables: [{ title: 'Budget', head: ['Category', 'Description', 'Estimated', 'Actual', 'Paid', 'Due date', 'Supplier', 'Notes'], rows: DEFAULT_BUDGET_CATEGORIES.map((c) => [c, '', '', '', '', '', '', '']) }] });
  const runsheet = () => ({ title: 'Event Run-Sheet Template', summary: [], tables: [{ title: 'Run-sheet', head: ['Day', 'Start', 'End', 'Activity', 'Location', 'Responsible', 'Department', 'Equipment', 'Notes'], rows: [['1', '07:00', '08:30', 'Setup and AV check', '', '', '', '', ''], ['1', '08:30', '08:45', 'Staff briefing', '', '', '', '', ''], ['1', '09:00', '09:45', 'Registration', '', '', '', '', ''], ...Array.from({ length: 12 }, () => ['', '', '', '', '', '', '', '', ''])] }] });
  const timeline = () => ({ title: 'Event Planning Timeline Template', summary: [], tables: [{ title: 'Timeline', head: ['Weeks before event (medium event)', 'Task', 'Workstream', 'Owner', 'Done'], rows: TIMELINE_TEMPLATE.map((t) => [t.weeksBefore > 0 ? t.weeksBefore : `${-t.weeksBefore} after`, t.title, t.workstream, '', '']) }] });
  const readiness = () => ({ title: 'Event Readiness Checklist', summary: [], tables: [{ title: 'Checklist', head: ['Area', 'Item', 'Priority', 'Yes / Partly / No / N/A'], rows: READINESS_ITEMS.map((i) => [i.area, i.text, i.weight, '']) }], notes: ['This checklist does not replace a risk assessment or competent safety advice.'] });
  const blankCtx = { eventName: '', eventType: '', description: '', dates: '', times: '', venueName: '', venueLocation: '', country: '', expectedAttendance: null, capacity: null, objectives: '', company: '', preparedBy: '', approvedBy: '', version: '1.0', revisionDate: '', brandColour: '#0D9488', eventManager: '', dutyManager: '', firstAidProvider: '', emergencyContact: '', assemblyPoint: '', nearestHospital: '', accessInfo: '', travelInfo: '', schedule: [], answers: DEFAULT_ANSWERS };
  const items: { title: string; desc: string; icon: typeof FileSpreadsheet; actions: [string, () => void][] }[] = [
    { title: 'Event budget template', desc: 'Standard categories with columns for estimates, actuals, payments and suppliers.', icon: FileSpreadsheet, actions: [['Excel', () => exportXlsx(budget(), meta)], ['CSV', () => exportCsv(budget(), meta)]] },
    { title: 'Run-sheet template', desc: 'Minute-by-minute running order with setup rows to get you started.', icon: FileSpreadsheet, actions: [['Excel', () => exportXlsx(runsheet(), meta)], ['PDF', () => exportPdf(runsheet(), meta)]] },
    { title: 'Planning timeline template', desc: 'Typical tasks and how many weeks before the event to do them.', icon: FileSpreadsheet, actions: [['Excel', () => exportXlsx(timeline(), meta)], ['PDF', () => exportPdf(timeline(), meta)]] },
    { title: 'Event readiness checklist', desc: '38 checks across venue, safety, finance, people and operations.', icon: ListChecks, actions: [['PDF', () => exportPdf(readiness(), meta)], ['CSV', () => exportCsv(readiness(), meta)]] },
    { title: 'Accessibility checklist', desc: 'Prompt list for accessible venues and events.', icon: FileText, actions: [['Printable HTML', () => downloadDocHtml([accessibilityChecklist(blankCtx)], 'Accessibility Checklist', meta)]] },
    { title: 'Incident report form', desc: 'Blank form for recording incidents on the day.', icon: FileText, actions: [['Printable HTML', () => downloadDocHtml([incidentReport(blankCtx)], 'Incident Report Form', meta)]] },
  ];
  return (
    <Page title="Free event templates" intro="Download ready-to-use templates. They are generated in your browser — no sign-up, no email address needed.">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {items.map((it) => (
          <section key={it.title} className="card flex flex-col p-6">
            <it.icon className="text-turquoise-ink" aria-hidden="true" />
            <h2 className="mt-3 font-bold">{it.title}</h2><p className="mt-1 flex-1 text-sm text-slate-700">{it.desc}</p>
            <div className="mt-4 flex flex-wrap gap-2">{it.actions.map(([l, fn]) => <button key={l} className="btn-outline btn-sm" onClick={() => void fn()}><Download size={14} /> {l}</button>)}</div>
          </section>
        ))}
      </div>
      <section className="mt-10 rounded-2xl bg-midnight p-8 text-white"><h2 className="text-xl font-bold text-white">Want these filled in for you?</h2><p className="mt-2 text-slate-300">Premium tools calculate totals, flag overlaps and overspends, and generate complete document packs from details you enter once.</p><Link to="/pricing" className="btn-primary mt-4">See premium tools</Link></section>
    </Page>
  );
}

function LegalView({ l }: { l: LegalPage }) {
  return <Page title={l.title} crumbs={[{ label: 'Home', to: '/' }, { label: l.title }]}><article className="card max-w-4xl p-6 sm:p-8"><RichText sections={l.sections} /></article></Page>;
}
export function LegalPageView() {
  const { slug } = useParams();
  const l = LEGAL.find((x) => x.slug === slug);
  return l ? <LegalView l={l} /> : <NotFound />;
}
export function AccessibilityPage() {
  return <LegalView l={ACCESSIBILITY} />;
}

export function planLabel(id: PlanId) {
  return `${PLANS[id].name} (${formatPlanPrice(PLANS[id])})`;
}
