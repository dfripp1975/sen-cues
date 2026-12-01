import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Calculator, Wallet, ListOrdered, FileText, TrendingUp, Download, Sparkles, AlertTriangle, ArrowRight, HardDriveDownload } from 'lucide-react';
import { useProjects, useDocuments } from '@/hooks/useData';
import { usePrefs, useFormat } from '@/hooks/usePrefs';
import { usePremium } from '@/premium/PremiumContext';
import { summariseEvent } from '@/engines/eventSummary';
import { createDemoProject } from '@/storage/demo';
import { savePrefs } from '@/storage/prefs';
import { storageMode } from '@/storage/idb';
import { toolById, POPULAR_TOOLS, AVAILABLE_TOOLS, availableInCategory } from '@/registry/tools';
import { CATEGORIES } from '@/registry/categories';
import { ToolCard } from '@/components/ToolCard';
import { CategoryIcon } from '@/components/Icon';
import { EmptyState, Notice, ProgressBar, Stat, useToast } from '@/components/ui';
import { parseISODate } from '@/lib/format';
import { daysBetween } from '@/engines/dates';
import { PLANS } from '@shared/pricing';

export default function Dashboard() {
  const { data: projects, loading, error } = useProjects();
  const { data: docs } = useDocuments();
  const prefs = usePrefs();
  const fmt = useFormat();
  const toast = useToast();
  const { entitlement, isPremium } = usePremium();
  const [creatingDemo, setCreatingDemo] = useState(false);
  const today = useMemo(() => new Date(), []);
  const live = projects.filter((p) => !p.archived);
  const upcoming = live.filter((p) => { const d = parseISODate(p.startDate); return d && daysBetween(today, d) >= 0; }).sort((a, b) => a.startDate.localeCompare(b.startDate));
  const completed = projects.filter((p) => p.status === 'completed' || (parseISODate(p.endDate || p.startDate) && daysBetween(today, parseISODate(p.endDate || p.startDate)!) < 0));
  const active = live.filter((p) => !completed.includes(p) && p.status !== 'cancelled');
  const summaries = useMemo(() => live.map((p) => ({ p, s: summariseEvent(p, today) })), [live, today]);
  const deadlines = summaries.flatMap(({ p, s }) => s.deadlines.map((d) => ({ ...d, project: p }))).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8);
  const recent = prefs.recent.map((r) => toolById(r.id)).filter((t) => t && t.status === 'available').slice(0, 6);
  const favs = prefs.favourites.map(toolById).filter((t) => t && t.status === 'available');
  const backupDue = live.length > 0 && (!prefs.lastBackupAt || Date.now() - prefs.lastBackupAt > 14 * 864e5);
  const recommended = (isPremium ? AVAILABLE_TOOLS.filter((t) => t.access === 'premium') : POPULAR_TOOLS).filter((t) => !prefs.recent.some((r) => r.id === t.id)).slice(0, 4);
  const first = upcoming[0] ?? active[0];
  const evq = first ? `?event=${first.id}` : '';

  const demo = async () => {
    setCreatingDemo(true);
    try {
      const p = await createDemoProject();
      savePrefs({ demoOffered: true, activeProjectId: p.id });
      toast('Demonstration project created — delete it any time from My Events');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not create the demo', 'error');
    } finally {
      setCreatingDemo(false);
    }
  };

  const quick = [
    ['/app/events/new', 'Create Event', CalendarDays],
    [`/app/tools/event-profit-calculator${evq}`, 'Calculate Profit', Calculator],
    [`/app/tools/event-budget-planner${evq}`, 'Create Budget', Wallet],
    [`/app/tools/event-run-sheet-generator${evq}`, 'Generate Run Sheet', ListOrdered],
    [`/app/tools/complete-event-document-pack${evq}`, 'Create Event Documents', FileText],
    [`/app/tools/ticket-sales-forecasting${evq}`, 'Forecast Ticket Sales', TrendingUp],
    ['/app/backup', 'Export Event Project', Download],
  ] as const;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">Welcome back</h1>
          <p className="mt-1 text-slate-700">{isPremium ? `Premium access active${entitlement.plan ? ` · ${PLANS[entitlement.plan].name}` : ''}${entitlement.expiresAt ? ` · until ${fmt.date(new Date(entitlement.expiresAt))}` : ''}.` : 'You’re on the free plan. '}{!isPremium && <Link to="/pricing">Upgrade to unlock premium tools</Link>}</p>
        </div>
        <Link to="/app/events/new" className="btn-dark"><CalendarDays size={16} /> Create New Event</Link>
      </div>

      {error && <Notice tone="error">{error}</Notice>}
      {storageMode() === 'memory' && <Notice tone="warning" title="Temporary storage only">Your browser is blocking site storage, so projects will be lost when you close this tab. Check your privacy settings or leave private browsing.</Notice>}
      {backupDue && <Notice tone="info" title="Back up your projects"><span>Projects are stored only in this browser. <Link to="/app/backup" className="font-semibold">Export a backup</Link> — {prefs.lastBackupAt ? `last backup ${fmt.date(new Date(prefs.lastBackupAt))}` : 'you haven’t made one yet'}.</span></Notice>}

      <section aria-label="Statistics" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Active events" value={loading ? '…' : active.length} />
        <Stat label="Upcoming events" value={loading ? '…' : upcoming.length} />
        <Stat label="Saved projects" value={loading ? '…' : projects.length} />
        <Stat label="Favourite tools" value={favs.length} />
        <Stat label="Saved documents" value={docs.length} />
        <Stat label="Completed events" value={completed.length} />
      </section>

      {!loading && !projects.length && (
        <EmptyState icon={<CalendarDays />} title="No event projects yet" action={<div className="flex flex-wrap justify-center gap-2"><Link to="/app/events/new" className="btn-dark">Create your first event</Link><button className="btn-outline" onClick={demo} disabled={creatingDemo}><Sparkles size={16} /> Explore a demo project</button></div>}>
          Create an event to keep its budget, tasks, run-sheet, sales and documents together. Or explore a clearly labelled demonstration project you can delete at any time.
        </EmptyState>
      )}

      <section aria-labelledby="qa-h">
        <h2 id="qa-h" className="text-lg font-bold">Quick actions</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
          {quick.map(([to, l, I]) => <Link key={l} to={to} className="card flex flex-col items-center gap-2 p-4 text-center text-sm font-semibold text-ink no-underline hover:shadow-lift"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-turquoise/15 text-turquoise-ink"><I size={20} /></span>{l}</Link>)}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card p-5 xl:col-span-2" aria-labelledby="up-h">
          <div className="flex items-center justify-between"><h2 id="up-h" className="text-lg font-bold">Upcoming events & planning progress</h2><Link to="/app/events" className="text-sm">All events</Link></div>
          {upcoming.length ? (
            <ul className="mt-4 divide-y divide-slate-100">
              {upcoming.slice(0, 5).map((p) => { const s = summaries.find((x) => x.p.id === p.id)!.s; return (
                <li key={p.id} className="py-3">
                  <Link to={`/app/events/${p.id}`} className="flex flex-wrap items-center justify-between gap-3 no-underline">
                    <span><span className="font-semibold text-ink">{p.name || 'Untitled event'}</span>{p.isDemo && <span className="badge-planned ml-2">Demo</span>}<span className="block text-sm text-slate">{fmt.date(p.startDate)} · {p.venueName || 'Venue TBC'}</span></span>
                    <span className="text-right text-sm"><span className="font-bold text-ink">{s.daysUntil === 0 ? 'Today' : `${s.daysUntil} days`}</span><span className="block text-slate">{s.planningProgress === null ? 'No tasks yet' : `${fmt.pct(s.planningProgress, 0)} planned`}</span></span>
                  </Link>
                  {s.planningProgress !== null && <div className="mt-2"><ProgressBar value={s.planningProgress} label={`Planning progress for ${p.name}`} /></div>}
                </li>
              ); })}
            </ul>
          ) : <p className="mt-3 text-sm text-slate">No upcoming events with dates. <Link to="/app/events/new">Create one</Link>.</p>}
        </section>
        <section className="card p-5" aria-labelledby="dl-h">
          <h2 id="dl-h" className="text-lg font-bold">Upcoming deadlines</h2>
          {deadlines.length ? (
            <ul className="mt-3 space-y-2">{deadlines.map((d, i) => (
              <li key={i} className={`rounded-lg border px-3 py-2 text-sm ${d.daysAway < 0 ? 'border-red-200 bg-red-50' : 'border-slate-200'}`}>
                <Link to={`/app/events/${d.project.id}?tab=${d.kind === 'payment' ? 'finance' : 'planning'}`} className="no-underline"><span className="flex items-center gap-1 font-medium text-ink">{d.daysAway < 0 && <AlertTriangle size={14} className="text-danger" aria-label="Overdue" />}{d.label}</span>
                <span className="text-xs text-slate">{d.project.name} · {fmt.date(d.date)} · {d.daysAway < 0 ? `${-d.daysAway} days overdue` : d.daysAway === 0 ? 'today' : `in ${d.daysAway} days`}</span></Link>
              </li>))}</ul>
          ) : <p className="mt-3 text-sm text-slate">Nothing due in the next 30 days.</p>}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5" aria-labelledby="rp-h">
          <h2 id="rp-h" className="text-lg font-bold">Recent projects</h2>
          {live.length ? <ul className="mt-3 space-y-1">{live.slice(0, 5).map((p) => <li key={p.id}><Link to={`/app/events/${p.id}`} className="flex items-center justify-between rounded-lg px-2 py-2 text-sm no-underline hover:bg-lightgrey"><span className="font-medium text-ink">{p.name || 'Untitled event'}</span><span className="text-xs text-slate">Updated {fmt.date(new Date(p.updatedAt))}</span></Link></li>)}</ul> : <p className="mt-3 text-sm text-slate">No projects yet.</p>}
        </section>
        <section className="card p-5" aria-labelledby="ru-h">
          <div className="flex items-center justify-between"><h2 id="ru-h" className="text-lg font-bold">Recently used tools</h2><Link to="/app/recent" className="text-sm">See all</Link></div>
          {recent.length ? <ul className="mt-3 grid gap-1 sm:grid-cols-2">{recent.map((t) => <li key={t!.id}><Link to={`/app/tools/${t!.slug}`} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-ink no-underline hover:bg-lightgrey"><CategoryIcon name={t!.icon} size={16} className="text-turquoise-ink" />{t!.name}</Link></li>)}</ul> : <p className="mt-3 text-sm text-slate">Tools you open will appear here.</p>}
        </section>
      </div>

      <section aria-labelledby="fav-h">
        <div className="flex items-center justify-between"><h2 id="fav-h" className="text-lg font-bold">Favourite tools</h2><Link to="/app/favourites" className="text-sm">Manage</Link></div>
        {favs.length ? <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{favs.slice(0, 4).map((t) => <ToolCard key={t!.id} tool={t!} basePath="/app/tools" />)}</div> : <p className="mt-2 text-sm text-slate">Star a tool to pin it here.</p>}
      </section>

      <section aria-labelledby="rec-h">
        <h2 id="rec-h" className="text-lg font-bold">Recommended tools</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{recommended.map((t) => <ToolCard key={t.id} tool={t} basePath="/app/tools" />)}</div>
      </section>

      <section aria-labelledby="cats-h">
        <h2 id="cats-h" className="text-lg font-bold">Available tool categories</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {CATEGORIES.map((c) => <Link key={c.id} to={`/app/tools?category=${c.id}`} className="card flex items-center gap-3 p-3 text-sm no-underline hover:shadow-lift"><CategoryIcon name={c.icon} size={18} className="text-turquoise-ink" /><span><span className="block font-semibold text-ink">{c.short}</span><span className="text-xs text-slate">{availableInCategory(c.id).length} available</span></span></Link>)}
        </div>
      </section>

      {projects.length > 0 && !projects.some((p) => p.isDemo) && !prefs.demoOffered && (
        <p className="text-sm text-slate"><button className="font-semibold text-turquoise-ink underline" onClick={demo}>Add a demonstration project</button> to see a fully populated example. <ArrowRight size={12} className="inline" /></p>
      )}
      <p className="flex items-center gap-2 text-xs text-slate"><HardDriveDownload size={14} aria-hidden="true" /> Projects are stored in this browser on this device.</p>
    </div>
  );
}
