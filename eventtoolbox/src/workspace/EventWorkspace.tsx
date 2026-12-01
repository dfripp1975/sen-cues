import { useEffect, useMemo, useState } from 'react';
import { savePrefs } from '@/storage/prefs';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Pencil, Copy, Archive, Download, RotateCcw, Trash2, Plus, ArrowRight, ArchiveRestore } from 'lucide-react';
import { useProject, useDocuments } from '@/hooks/useData';
import { useFormat } from '@/hooks/usePrefs';
import { summariseEvent } from '@/engines/eventSummary';
import { summariseBudget } from '@/engines/budget';
import { analyseTasks } from '@/engines/tasks';
import { durationOf, fmtDuration, sortRunItems } from '@/engines/runsheet';
import { deleteProject, duplicateProject, resetProject, updateProject } from '@/storage/repo';
import { availableInCategory, toolsInCategory } from '@/registry/tools';
import { CATEGORIES, CategoryId } from '@/registry/categories';
import { Breadcrumbs, Notice, ProgressBar, Stat, useConfirm, useToast } from '@/components/ui';
import { ToolCard } from '@/components/ToolCard';
import { exportProjects } from './projectActions';
import { STATUS_LABEL } from './Events';
import { uid, toISODate } from '@/lib/format';
import type { EventProject } from '@/storage/types';
import type { Formatters } from '@/hooks/usePrefs';
import { downloadDocPdf } from '@/documents/render';

const TABS: { id: string; label: string; cat?: CategoryId }[] = [
  { id: 'overview', label: 'Overview' }, { id: 'finance', label: 'Finance', cat: 'finance' }, { id: 'tickets', label: 'Ticket Sales', cat: 'tickets' },
  { id: 'planning', label: 'Planning', cat: 'planning' }, { id: 'marketing', label: 'Marketing', cat: 'marketing' }, { id: 'venue', label: 'Venue', cat: 'venue' },
  { id: 'documents', label: 'Documents', cat: 'documents' }, { id: 'attendees', label: 'Attendees', cat: 'attendees' }, { id: 'catering', label: 'Catering', cat: 'catering' },
  { id: 'operations', label: 'Operations', cat: 'operations' }, { id: 'reports', label: 'Reports', cat: 'analytics' },
];

function ToolsFor({ cat, p }: { cat: CategoryId; p: EventProject }) {
  const avail = availableInCategory(cat);
  const planned = toolsInCategory(cat).filter((t) => t.status === 'planned').length;
  const c = CATEGORIES.find((x) => x.id === cat)!;
  return (
    <section>
      <h3 className="font-bold">{c.name} tools for this event</h3>
      {avail.length ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {avail.map((t) => <Link key={t.id} to={`/app/tools/${t.slug}?event=${p.id}`} className="card flex items-center justify-between gap-2 p-4 text-sm no-underline hover:shadow-lift"><span><span className="block font-semibold text-ink">{t.name}</span><span className="text-xs text-slate">{p.toolData[t.id] ? 'Saved inputs' : 'Not used yet'}</span></span><span className="flex items-center gap-2">{t.access === 'free' ? <span className="badge-free">Free</span> : <span className="badge-premium">Premium</span>}<ArrowRight size={16} className="text-turquoise-ink" /></span></Link>)}
        </div>
      ) : <p className="mt-2 text-sm text-slate">No {c.short.toLowerCase()} tools are available yet.</p>}
      {planned > 0 && <p className="mt-2 text-xs text-slate">{planned} more {c.short.toLowerCase()} tools are on the <Link to={`/categories/${c.slug}`}>roadmap</Link>.</p>}
    </section>
  );
}

function Overview({ p, fmt }: { p: EventProject; fmt: Formatters }) {
  const s = useMemo(() => summariseEvent(p, new Date()), [p]);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        <Stat label="Days until event" value={s.daysUntil === null ? '—' : s.daysUntil < 0 ? 'Event passed' : s.daysUntil === 0 ? 'Today' : s.daysUntil} tone="brand" />
        <Stat label="Expected ticket revenue" value={fmt.money(s.expectedTicketRevenue)} sub={p.ticketPrice !== null && p.expectedAttendance !== null ? `${fmt.num(p.expectedAttendance)} × ${fmt.money(p.ticketPrice)}` : 'Add ticket price and attendance'} />
        <Stat label="Other expected revenue" value={fmt.money(s.otherRevenue)} />
        <Stat label="Estimated expenses" value={fmt.money(s.estimatedExpenses)} sub={p.budgetItems.length ? 'From budget (projected)' : 'From event budget'} />
        <Stat label="Projected profit" value={fmt.money(s.projectedProfit)} tone={s.projectedProfit === null ? 'default' : s.projectedProfit >= 0 ? 'good' : 'bad'} />
        <Stat label="Break-even attendance" value={s.breakEvenAttendance === null ? '—' : fmt.num(s.breakEvenAttendance)} sub={s.breakEvenNote ?? 'Paid tickets'} tone={s.breakEvenNote ? 'warn' : 'default'} />
        <Stat label="Tickets sold" value={fmt.num(s.ticketsSold)} sub={s.percentSold !== null ? `${fmt.pct(s.percentSold)} of capacity` : undefined} />
        <Stat label="Remaining inventory" value={s.remainingInventory === null ? '—' : fmt.num(s.remainingInventory)} />
        <Stat label="Budget utilisation" value={fmt.pct(s.budgetUtilisation)} tone={(s.budgetUtilisation ?? 0) > 100 ? 'bad' : 'default'} />
        <Stat label="Outstanding tasks" value={s.outstandingTasks} />
        <Stat label="Planning progress" value={fmt.pct(s.planningProgress, 0)} />
        <Stat label="Deadlines (30 days)" value={s.deadlines.length} sub={s.overdueCount ? `${s.overdueCount} overdue` : undefined} tone={s.overdueCount ? 'warn' : 'default'} />
      </div>
      {s.planningProgress !== null && <div className="card p-5"><div className="mb-2 flex justify-between text-sm font-semibold"><span>Planning progress</span><span>{fmt.pct(s.planningProgress, 0)}</span></div><ProgressBar value={s.planningProgress} label="Planning progress" /></div>}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5"><h3 className="font-bold">Upcoming deadlines</h3>
          {s.deadlines.length ? <ul className="mt-3 divide-y divide-slate-100 text-sm">{s.deadlines.map((d, i) => <li key={i} className="flex justify-between gap-3 py-2"><span className={d.daysAway < 0 ? 'font-semibold text-danger' : ''}>{d.label}</span><span className="shrink-0 text-slate">{fmt.date(d.date)}</span></li>)}</ul> : <p className="mt-2 text-sm text-slate">Nothing due in the next 30 days.</p>}
        </section>
        <section className="card p-5"><h3 className="font-bold">Event details</h3>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {[['Type', p.type], ['Dates', p.startDate ? `${fmt.date(p.startDate)}${p.endDate && p.endDate !== p.startDate ? ' – ' + fmt.date(p.endDate) : ''}` : '—'], ['Times', p.startTime ? `${fmt.time(p.startTime)}–${fmt.time(p.endTime)}` : '—'], ['Venue', p.venueName || '—'], ['Location', p.venueLocation || '—'], ['Capacity', fmt.num(p.capacity)], ['Currency', p.currency], ['Target', fmt.money(p.financialTarget)]].map(([k, v]) => <div key={k}><dt className="text-slate">{k}</dt><dd className="font-medium">{v}</dd></div>)}
          </dl>
          {p.objectives && <p className="mt-3 whitespace-pre-wrap text-sm"><span className="font-semibold">Objectives: </span>{p.objectives}</p>}
        </section>
      </div>
      <p className="text-xs text-slate">Figures are derived from this event’s details, budget, tasks and sales. Change the ticket price or budget and they update automatically. Break-even uses your budget as fixed costs{p.toolData['event-profit-calculator'] ? ' and the variable cost saved in the Event Profit Calculator' : ''}.</p>
    </div>
  );
}

function FinanceTab({ p, fmt }: { p: EventProject; fmt: Formatters }) {
  const b = summariseBudget(p.budgetItems, p.budget, new Date());
  return (
    <div className="space-y-6">
      {p.budgetItems.length ? (
        <div className="grid gap-3 sm:grid-cols-4"><Stat label="Planned budget" value={fmt.money(b.plannedBudget)} /><Stat label="Projected spend" value={fmt.money(b.projectedFinal)} tone={b.overBudget ? 'bad' : 'brand'} /><Stat label="Paid" value={fmt.money(b.totalPaid)} /><Stat label="Outstanding" value={fmt.money(b.outstanding)} /></div>
      ) : <Notice tone="info">No budget lines yet. Open the Advanced Event Budget Planner to build one.</Notice>}
      {b.warnings.length > 0 && <Notice tone="warning"><ul className="list-disc pl-5">{b.warnings.map((w) => <li key={w}>{w}</li>)}</ul></Notice>}
      <ToolsFor cat="finance" p={p} />
    </div>
  );
}

function TicketsTab({ p, fmt }: { p: EventProject; fmt: Formatters }) {
  const toast = useToast();
  const [date, setDate] = useState(toISODate(new Date()));
  const [qty, setQty] = useState('');
  const sold = p.salesRecords.reduce((a, r) => a + r.sold, 0);
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(qty);
    if (!Number.isFinite(n) || !date) return toast('Enter a date and a number of tickets', 'error');
    await updateProject(p.id, (x) => ({ salesRecords: [...x.salesRecords, { id: uid('s'), date, sold: n }] }));
    setQty('');
    toast('Sales recorded');
  };
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3"><Stat label="Tickets sold" value={fmt.num(sold)} tone="brand" /><Stat label="Capacity" value={fmt.num(p.capacity)} /><Stat label="Sales days recorded" value={new Set(p.salesRecords.map((r) => r.date)).size} /></div>
      <form onSubmit={add} className="card flex flex-wrap items-end gap-3 p-5">
        <div><label htmlFor="sale-date" className="label">Date</label><input id="sale-date" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div><label htmlFor="sale-qty" className="label">Tickets sold that day</label><input id="sale-qty" inputMode="numeric" className="input w-40" value={qty} onChange={(e) => setQty(e.target.value)} /></div>
        <button className="btn-dark"><Plus size={16} /> Record sales</button>
        <p className="w-full text-xs text-slate">Enter numbers from your ticketing platform. EventToolbox does not connect to ticketing platforms.</p>
      </form>
      <ToolsFor cat="tickets" p={p} />
    </div>
  );
}

function PlanningTab({ p, fmt }: { p: EventProject; fmt: Formatters }) {
  const a = analyseTasks(p.tasks, new Date());
  const rs = sortRunItems(p.runSheet).slice(0, 8);
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-4"><Stat label="Tasks" value={a.total} /><Stat label="Done" value={a.done} tone="good" /><Stat label="Overdue" value={a.overdue.length} tone={a.overdue.length ? 'bad' : 'default'} /><Stat label="Run-sheet items" value={p.runSheet.length} /></div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5"><h3 className="font-bold">Next tasks</h3>{a.dueSoon.length || a.overdue.length ? <ul className="mt-2 divide-y divide-slate-100 text-sm">{[...a.overdue, ...a.dueSoon].slice(0, 8).map((t) => <li key={t.id} className="flex justify-between py-2"><span>{t.title}</span><span className={a.overdue.includes(t) ? 'text-danger' : 'text-slate'}>{fmt.date(t.due)}</span></li>)}</ul> : <p className="mt-2 text-sm text-slate">No tasks due in the next 14 days.</p>}</section>
        <section className="card p-5"><h3 className="font-bold">Run-sheet preview</h3>{rs.length ? <ul className="mt-2 divide-y divide-slate-100 text-sm">{rs.map((r) => <li key={r.id} className="flex justify-between py-2"><span>{fmt.time(r.start)} {r.activity}</span><span className="text-slate">{fmtDuration(durationOf(r))}</span></li>)}</ul> : <p className="mt-2 text-sm text-slate">No run-sheet yet.</p>}</section>
      </div>
      <ToolsFor cat="planning" p={p} />
    </div>
  );
}

function DocumentsTab({ p }: { p: EventProject }) {
  const { data } = useDocuments();
  const docs = data.filter((d) => d.projectId === p.id);
  return (
    <div className="space-y-6">
      <section className="card p-5"><h3 className="font-bold">Saved documents for this event</h3>
        {docs.length ? <ul className="mt-2 divide-y divide-slate-100 text-sm">{docs.map((d) => <li key={d.id} className="flex items-center justify-between gap-2 py-2"><span>{d.title}</span><button className="btn-outline btn-sm" onClick={() => downloadDocPdf([d.doc], d.doc.meta.title, { projectId: p.id })}>PDF</button></li>)}</ul> : <p className="mt-2 text-sm text-slate">No saved document snapshots yet.</p>}
      </section>
      <ToolsFor cat="documents" p={p} />
    </div>
  );
}

export default function EventWorkspace() {
  const { id } = useParams();
  const p = useProject(id);
  const fmt = useFormat(p?.currency);
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'overview';
  const nav = useNavigate();
  const confirm = useConfirm();
  const toast = useToast();
  useEffect(() => {
    if (p?.id) savePrefs({ activeProjectId: p.id });
  }, [p?.id]);
  if (p === undefined) return <p className="text-slate" role="status">Loading event…</p>;
  if (p === null) return <Notice tone="error" title="Event not found">This event isn’t saved in this browser. It may have been deleted, or created on another device — <Link to="/app/backup">import a backup</Link> to restore it.</Notice>;
  const current = TABS.find((t) => t.id === tab) ?? TABS[0];
  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Dashboard', to: '/app' }, { label: 'My events', to: '/app/events' }, { label: p.name || 'Untitled event' }]} />
      {p.isDemo && <Notice tone="info">This is the demonstration project with example data. Explore and edit it freely, then delete it when you’re finished.</Notice>}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h1 className="text-2xl font-extrabold sm:text-3xl">{p.name || 'Untitled event'}</h1><p className="mt-1 text-slate-700">{STATUS_LABEL[p.status]} · {p.type}{p.startDate ? ` · ${fmt.date(p.startDate)}` : ''}{p.archived ? ' · Archived' : ''}</p></div>
        <div className="flex flex-wrap gap-1">
          <Link to={`/app/events/${p.id}/edit`} className="btn-outline btn-sm"><Pencil size={14} /> Edit</Link>
          <button className="btn-ghost btn-sm" onClick={async () => { const c = await duplicateProject(p.id); toast('Event duplicated'); nav(`/app/events/${c.id}`); }}><Copy size={14} /> Duplicate</button>
          <button className="btn-ghost btn-sm" onClick={async () => { await updateProject(p.id, { archived: !p.archived }); toast(p.archived ? 'Restored' : 'Archived'); }}>{p.archived ? <ArchiveRestore size={14} /> : <Archive size={14} />} {p.archived ? 'Unarchive' : 'Archive'}</button>
          <button className="btn-ghost btn-sm" onClick={() => exportProjects([p], p.name || 'event')}><Download size={14} /> Export</button>
          <button className="btn-ghost btn-sm" onClick={async () => { if (await confirm({ title: 'Reset planning data?', message: 'This clears the budget, tasks, run-sheet, sales records, cash flow and saved tool inputs for this event. Event details are kept. This cannot be undone.', confirmLabel: 'Reset', danger: true })) { await resetProject(p.id); toast('Event reset'); } }}><RotateCcw size={14} /> Reset</button>
          <button className="btn-ghost btn-sm text-danger" onClick={async () => { if (await confirm({ title: 'Delete this event?', message: 'The event and its saved documents will be permanently removed from this device. This cannot be undone.', confirmLabel: 'Delete permanently', danger: true })) { await deleteProject(p.id); toast('Event deleted'); nav('/app/events'); } }}><Trash2 size={14} /> Delete</button>
        </div>
      </div>
      <div role="tablist" aria-label="Event workspace sections" className="-mx-1 flex gap-1 overflow-x-auto border-b border-slate-200 pb-px">
        {TABS.map((t) => <button key={t.id} role="tab" aria-selected={current.id === t.id} id={`tab-${t.id}`} aria-controls="tabpanel" onClick={() => setParams({ tab: t.id }, { replace: true })} className={`whitespace-nowrap rounded-t-lg px-4 py-2.5 text-sm font-semibold ${current.id === t.id ? 'border-b-2 border-turquoise-dark text-ink' : 'text-slate hover:text-ink'}`}>{t.label}</button>)}
      </div>
      <div role="tabpanel" id="tabpanel" aria-labelledby={`tab-${current.id}`}>
        {current.id === 'overview' && <Overview p={p} fmt={fmt} />}
        {current.id === 'finance' && <FinanceTab p={p} fmt={fmt} />}
        {current.id === 'tickets' && <TicketsTab p={p} fmt={fmt} />}
        {current.id === 'planning' && <PlanningTab p={p} fmt={fmt} />}
        {current.id === 'documents' && <DocumentsTab p={p} />}
        {current.id === 'venue' && <div className="space-y-6"><section className="card p-5 text-sm"><h3 className="font-bold">Venue</h3><p className="mt-2">{p.venueName || 'No venue set'}{p.venueLocation && ` · ${p.venueLocation}`}</p><p className="mt-1 text-slate">Capacity: {fmt.num(p.capacity)}. Confirm the maximum capacity for your layout with your venue — planning estimates are not certified safe capacities.</p></section><ToolsFor cat="venue" p={p} /></div>}
        {current.cat && !['overview', 'finance', 'tickets', 'planning', 'documents', 'venue'].includes(current.id) && <ToolsFor cat={current.cat} p={p} />}
      </div>
      {current.id === 'overview' && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{['event-profit-calculator', 'event-budget-planner', 'run-sheet-generator', 'complete-event-document-pack'].map((tid) => { const t = availableInCategory('finance').concat(availableInCategory('planning'), availableInCategory('documents')).find((x) => x.id === tid); return t ? <ToolCard key={tid} tool={t} basePath="/app/tools" /> : null; })}</div>}
    </div>
  );
}
