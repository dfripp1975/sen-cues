import { Link } from 'react-router-dom';
import { ArrowRight, Clock, TrendingUp, ShieldCheck, Sheet, FileText, Layers, PiggyBank, HardDrive, CheckCircle2 } from 'lucide-react';
import { SearchBox } from '@/components/SearchBox';
import { ToolCard } from '@/components/ToolCard';
import { CategoryIcon } from '@/components/Icon';
import { PricingCards } from '@/components/PricingCards';
import { CATEGORIES } from '@/registry/categories';
import { POPULAR_TOOLS, availableInCategory, AVAILABLE_TOOLS, TOOLS } from '@/registry/tools';
import { FAQS } from '@/content/faq';

function DashboardPreview() {
  return (
    <div className="relative" aria-label="Illustration of the EventToolbox dashboard using example data" role="img">
      <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-turquoise/30 to-transparent blur-2xl" aria-hidden="true" />
      <div className="relative rounded-2xl border border-white/10 bg-deepnavy p-4 shadow-lift" aria-hidden="true">
        <div className="flex items-center justify-between">
          <div className="flex gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-red-400" /><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /><span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /></div>
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-300">Example data</span>
        </div>
        <div className="mt-4 rounded-xl bg-white p-4 text-ink">
          <div className="flex items-center justify-between"><div><p className="text-xs text-slate">Summer Business Summit</p><p className="font-bold">Event overview</p></div><span className="badge bg-emerald-50 text-emerald-800">42 days to go</span></div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[['Projected profit', '£4,860', 'text-emerald-700'], ['Break-even', '138 tickets', 'text-ink'], ['Tickets sold', '212 / 300', 'text-ink']].map(([l, v, c]) => (
              <div key={l} className="rounded-lg bg-lightgrey p-2"><p className="text-[10px] text-slate">{l}</p><p className={`text-sm font-bold ${c}`}>{v}</p></div>
            ))}
          </div>
          <div className="mt-3 flex h-20 items-end gap-1.5" >
            {[30, 42, 38, 55, 61, 58, 72, 80, 76, 88, 94, 100].map((h, i) => <div key={i} className={`flex-1 rounded-t ${i > 8 ? 'bg-turquoise/50' : 'bg-turquoise-dark'}`} style={{ height: `${h}%` }} />)}
          </div>
          <p className="mt-1 text-[10px] text-slate">Ticket sales forecast</p>
          <div className="mt-3 space-y-1.5">
            <div className="flex justify-between text-[11px]"><span>Planning progress</span><span className="font-semibold">68%</span></div>
            <div className="h-1.5 rounded-full bg-lightgrey"><div className="h-full w-[68%] rounded-full bg-turquoise-dark" /></div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded-lg border border-slate-200 p-2"><p className="font-semibold">09:00 Registration</p><p className="text-slate">Foyer · Front of house</p></div>
            <div className="rounded-lg border border-slate-200 p-2"><p className="font-semibold">Run-sheet.pdf</p><p className="text-slate">Ready to download</p></div>
          </div>
        </div>
      </div>
    </div>
  );
}

const BENEFITS = [
  [Clock, 'Save hours of admin', 'Calculations, timelines and documents that take minutes instead of evenings.'],
  [TrendingUp, 'Understand profitability', 'See profit, break-even and scenarios before you commit to costs.'],
  [ShieldCheck, 'Reduce planning mistakes', 'Validation, warnings and checklists catch the things that slip through.'],
  [Sheet, 'Replace complicated spreadsheets', 'Purpose-built tools instead of fragile formulas.'],
  [FileText, 'Create professional documents', 'Event plans, briefs and packs from details you enter once.'],
  [Layers, 'Manage multiple events', 'Keep a separate workspace for every event you run.'],
  [PiggyBank, 'Avoid expensive software', 'One-off pricing with no automatic renewals.'],
  [HardDrive, 'Keep data on your device', 'Your event information stays in your browser, not on our servers.'],
] as const;

export default function Home() {
  return (
    <>
      <section className="relative overflow-hidden bg-midnight text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(45,212,191,0.18),transparent_45%)]" aria-hidden="true" />
        <div className="container-x relative grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-turquoise">The event organiser’s toolbox</p>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">Everything You Need to Deliver Better Events.</h1>
            <p className="mt-6 max-w-xl text-lg text-slate-300">Plan smarter, manage your budget, forecast ticket sales, create professional event documents and stay organised with one powerful collection of event planning tools.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/tools" className="btn-primary px-6 text-base">Explore Event Tools <ArrowRight size={18} /></Link>
              <Link to="/pricing" className="btn btn-outline border-white/30 bg-transparent px-6 text-base text-white hover:bg-white/10">Get Premium Access</Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-300">
              {['10 free tools, no sign-up', 'Works with any ticketing platform', 'Your data stays on your device'].map((t) => <li key={t} className="flex items-center gap-2"><CheckCircle2 size={16} className="text-turquoise" aria-hidden="true" />{t}</li>)}
            </ul>
          </div>
          <DashboardPreview />
        </div>
      </section>

      <section className="relative z-10 -mt-8">
        <div className="container-x"><div className="mx-auto max-w-3xl"><SearchBox large /></div></div>
      </section>

      <section className="container-x py-16" aria-labelledby="cat-h">
        <div className="max-w-2xl"><p className="eyebrow">Tool categories</p><h2 id="cat-h" className="mt-2 text-3xl font-extrabold">Tools for every part of your event</h2>
          <p className="mt-3 text-slate-700">{AVAILABLE_TOOLS.length} tools are available today across ten categories, with more on the roadmap.</p></div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {CATEGORIES.map((c) => {
            const n = availableInCategory(c.id).length;
            return (
              <Link key={c.id} to={`/categories/${c.slug}`} className="card group flex flex-col p-5 no-underline transition hover:-translate-y-0.5 hover:shadow-lift">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-midnight text-turquoise"><CategoryIcon name={c.icon} size={22} /></span>
                <h3 className="mt-4 font-semibold text-ink">{c.name}</h3>
                <p className="mt-1 flex-1 text-sm text-slate">{c.description}</p>
                <p className="mt-3 text-xs font-semibold text-turquoise-ink">{n ? `${n} tool${n === 1 ? '' : 's'} available` : 'Coming soon'}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="bg-white py-16" aria-labelledby="pop-h">
        <div className="container-x">
          <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Popular tools</p><h2 id="pop-h" className="mt-2 text-3xl font-extrabold">Start with the essentials</h2></div><Link to="/tools" className="btn-outline">View all tools</Link></div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{POPULAR_TOOLS.map((t) => <ToolCard key={t.id} tool={t} />)}</div>
        </div>
      </section>

      <section className="container-x py-16" aria-labelledby="how-h">
        <p className="eyebrow">How it works</p><h2 id="how-h" className="mt-2 text-3xl font-extrabold">Three simple steps</h2>
        <ol className="mt-8 grid gap-6 md:grid-cols-3">
          {[['Choose an event tool', 'Search or browse by category. Free tools open instantly — no account needed.'], ['Enter your event information', 'Type your figures, load an example, or pull details from a saved event project.'], ['Calculate, plan, save or download', 'Results update as you type. Save to your event or download PDF, Excel and CSV.']].map(([t, d], i) => (
            <li key={t} className="card p-6"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-turquoise text-lg font-extrabold text-midnight">{i + 1}</span><h3 className="mt-4 text-lg font-bold">{t}</h3><p className="mt-2 text-sm text-slate-700">{d}</p></li>
          ))}
        </ol>
      </section>

      <section className="bg-midnight py-16 text-white" aria-labelledby="ben-h">
        <div className="container-x">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-turquoise">Why EventToolbox</p><h2 id="ben-h" className="mt-2 text-3xl font-extrabold text-white">Better tools. Better events.</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {BENEFITS.map(([Icon, t, d]) => <div key={t} className="rounded-2xl border border-white/10 bg-white/5 p-5"><Icon className="text-turquoise" aria-hidden="true" /><h3 className="mt-3 font-semibold text-white">{t}</h3><p className="mt-1 text-sm text-slate-300">{d}</p></div>)}
          </div>
        </div>
      </section>

      <section className="container-x py-16" aria-labelledby="price-h">
        <div className="text-center"><p className="eyebrow">Pricing</p><h2 id="price-h" className="mt-2 text-3xl font-extrabold">Simple, one-off pricing</h2><p className="mx-auto mt-3 max-w-2xl text-slate-700">Start free. Upgrade when you need premium planners and documents. No subscriptions that renew without asking.</p></div>
        <div className="mt-10"><PricingCards compact /></div>
        <p className="mt-6 text-center"><Link to="/pricing" className="font-semibold">Compare plans in detail →</Link></p>
      </section>

      <section className="bg-white py-16" aria-labelledby="faq-h">
        <div className="container-x grid gap-10 lg:grid-cols-3">
          <div><p className="eyebrow">FAQ</p><h2 id="faq-h" className="mt-2 text-3xl font-extrabold">Questions, answered</h2><p className="mt-3 text-slate-700">Can’t find what you need? Visit the <Link to="/help">Help Centre</Link> or <Link to="/contact">contact us</Link>.</p></div>
          <div className="divide-y divide-slate-200 lg:col-span-2">
            {FAQS.slice(0, 12).map((f) => <details key={f.q} className="py-4"><summary className="cursor-pointer font-semibold text-ink">{f.q}</summary><p className="mt-2 text-slate-700">{f.a}</p></details>)}
          </div>
        </div>
      </section>

      <section className="container-x py-16">
        <div className="rounded-3xl bg-gradient-to-br from-turquoise-dark to-midnight p-10 text-center text-white">
          <h2 className="text-3xl font-extrabold text-white">Plan your next event with confidence</h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-200">Try the Event Profit Calculator now — it’s free and takes two minutes. {TOOLS.length} tools are on the roadmap.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3"><Link to="/tools/event-profit-calculator" className="btn-primary">Calculate event profit</Link><Link to="/app" className="btn btn-outline border-white/30 bg-transparent text-white hover:bg-white/10">Open my dashboard</Link></div>
        </div>
      </section>
    </>
  );
}
