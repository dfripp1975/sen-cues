import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CalendarDays, Copy, Archive, ArchiveRestore, Trash2, Download, Pencil } from 'lucide-react';
import { useProjects, useProject } from '@/hooks/useData';
import { useFormat, usePrefs } from '@/hooks/usePrefs';
import { createProject, deleteProject, duplicateProject, updateProject } from '@/storage/repo';
import { EventProject, EventStatus, EVENT_TYPES } from '@/storage/types';
import { CURRENCIES, COUNTRIES } from '@/config/currencies';
import { Breadcrumbs, EmptyState, NumberField, SelectField, TextArea, TextField, Notice, Segmented, useConfirm, useToast } from '@/components/ui';
import { exportProjects } from './projectActions';
import { parseISODate } from '@/lib/format';

export const STATUS_LABEL: Record<EventStatus, string> = { planning: 'Planning', confirmed: 'Confirmed', live: 'Live', completed: 'Completed', cancelled: 'Cancelled' };

export function MyEvents() {
  const { data, loading } = useProjects();
  const fmt = useFormat();
  const confirm = useConfirm();
  const toast = useToast();
  const nav = useNavigate();
  const [view, setView] = useState<'active' | 'archived' | 'all'>('active');
  const list = data.filter((p) => (view === 'all' ? true : view === 'archived' ? p.archived : !p.archived));
  const del = async (p: EventProject) => {
    if (await confirm({ title: 'Delete this event?', message: <>“{p.name || 'Untitled event'}” and its saved documents will be permanently deleted from this device. This cannot be undone. Consider exporting a backup first.</>, confirmLabel: 'Delete permanently', danger: true })) {
      await deleteProject(p.id);
      toast('Event deleted');
    }
  };
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-2xl font-extrabold">My events</h1><p className="text-slate-700">Every event project saved in this browser.</p></div><Link to="/app/events/new" className="btn-dark"><CalendarDays size={16} /> Create New Event</Link></div>
      <Segmented label="Show" value={view} onChange={setView} options={[{ value: 'active', label: 'Active' }, { value: 'archived', label: 'Archived' }, { value: 'all', label: 'All' }]} />
      {!loading && !list.length && <EmptyState icon={<CalendarDays />} title={view === 'archived' ? 'No archived events' : 'No events yet'} action={<Link to="/app/events/new" className="btn-dark">Create an event</Link>}>Create a project for each event you organise.</EmptyState>}
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((p) => (
          <li key={p.id} className="card flex flex-col p-5">
            <div className="flex items-start justify-between gap-2">
              <Link to={`/app/events/${p.id}`} className="text-lg font-bold text-ink no-underline hover:underline">{p.name || 'Untitled event'}</Link>
              <span className="flex shrink-0 gap-1">{p.isDemo && <span className="badge-planned">Demo</span>}<span className="badge bg-lightgrey text-ink">{STATUS_LABEL[p.status]}</span></span>
            </div>
            <p className="mt-1 text-sm text-slate">{p.startDate ? fmt.date(p.startDate) : 'Date TBC'} · {p.venueName || 'Venue TBC'} · {p.type}</p>
            <p className="mt-1 text-xs text-slate">Updated {fmt.date(new Date(p.updatedAt))}{p.archived ? ' · Archived' : ''}</p>
            <div className="mt-4 flex flex-wrap gap-1 border-t border-slate-100 pt-3">
              <Link to={`/app/events/${p.id}`} className="btn-dark btn-sm">Open</Link>
              <Link to={`/app/events/${p.id}/edit`} className="btn-ghost btn-sm" aria-label={`Edit ${p.name}`}><Pencil size={14} /></Link>
              <button className="btn-ghost btn-sm" aria-label={`Duplicate ${p.name}`} onClick={async () => { const c = await duplicateProject(p.id); toast('Event duplicated'); nav(`/app/events/${c.id}`); }}><Copy size={14} /></button>
              <button className="btn-ghost btn-sm" aria-label={p.archived ? `Unarchive ${p.name}` : `Archive ${p.name}`} onClick={async () => { await updateProject(p.id, { archived: !p.archived }); toast(p.archived ? 'Event restored' : 'Event archived'); }}>{p.archived ? <ArchiveRestore size={14} /> : <Archive size={14} />}</button>
              <button className="btn-ghost btn-sm" aria-label={`Export ${p.name}`} onClick={() => exportProjects([p], p.name || 'event')}><Download size={14} /></button>
              <button className="btn-ghost btn-sm text-danger" aria-label={`Delete ${p.name}`} onClick={() => del(p)}><Trash2 size={14} /></button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

type Form = Pick<EventProject, 'name' | 'type' | 'description' | 'startDate' | 'endDate' | 'startTime' | 'endTime' | 'venueName' | 'venueLocation' | 'country' | 'currency' | 'expectedAttendance' | 'capacity' | 'ticketPrice' | 'otherRevenue' | 'financialTarget' | 'budget' | 'objectives' | 'status' | 'notes'>;

export function EventForm() {
  const { id } = useParams();
  const existing = useProject(id);
  const prefs = usePrefs();
  const nav = useNavigate();
  const toast = useToast();
  if (id && existing === undefined) return <p className="text-slate">Loading…</p>;
  if (id && existing === null) return <Notice tone="error">This event was not found on this device.</Notice>;
  return <EventFormInner key={existing?.id ?? 'new'} existing={existing ?? null} defaults={{ currency: prefs.currency, country: prefs.country }} onSaved={(p, isNew) => { toast(isNew ? 'Event created' : 'Event saved'); nav(`/app/events/${p.id}`); }} />;
}

function EventFormInner({ existing, defaults, onSaved }: { existing: EventProject | null; defaults: { currency: string; country: string }; onSaved: (p: EventProject, isNew: boolean) => void }) {
  const init: Form = existing ?? { name: '', type: 'Conference', description: '', startDate: '', endDate: '', startTime: '', endTime: '', venueName: '', venueLocation: '', country: defaults.country, currency: defaults.currency, expectedAttendance: null, capacity: null, ticketPrice: null, otherRevenue: null, financialTarget: null, budget: null, objectives: '', status: 'planning', notes: '' };
  const [f, setF] = useState<Form>(init);
  const [submitted, setSubmitted] = useState(false);
  const set = (patch: Partial<Form>) => setF((x) => ({ ...x, ...patch }));
  const errors = useMemo(() => {
    const e: Partial<Record<keyof Form, string>> = {};
    if (!f.name.trim()) e.name = 'Enter an event name.';
    if (f.startDate && !parseISODate(f.startDate)) e.startDate = 'Enter a valid date.';
    if (f.endDate && f.startDate && f.endDate < f.startDate) e.endDate = 'End date cannot be before the start date.';
    if (f.capacity !== null && f.capacity < 0) e.capacity = 'Capacity cannot be negative.';
    if (f.expectedAttendance !== null && f.capacity !== null && f.expectedAttendance > f.capacity) e.expectedAttendance = 'Expected attendance is above capacity.';
    for (const k of ['ticketPrice', 'budget', 'otherRevenue', 'expectedAttendance'] as const) if (f[k] !== null && (f[k] as number) < 0) e[k] = 'Cannot be negative.';
    return e;
  }, [f]);
  const err = (k: keyof Form) => (submitted ? errors[k] : undefined);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length) return;
    const clean = { ...f, name: f.name.trim(), endDate: f.endDate || f.startDate };
    if (existing) onSaved(await updateProject(existing.id, clean), false);
    else onSaved(await createProject(clean), true);
  };
  const sym = CURRENCIES.find((c) => c.code === f.currency)?.code ?? '';
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Breadcrumbs items={[{ label: 'Dashboard', to: '/app' }, { label: 'My events', to: '/app/events' }, { label: existing ? 'Edit event' : 'Create new event' }]} />
      <h1 className="text-2xl font-extrabold">{existing ? `Edit ${existing.name || 'event'}` : 'Create new event'}</h1>
      <form onSubmit={save} noValidate className="space-y-6">
        {submitted && Object.keys(errors).length > 0 && <Notice tone="error">Please fix the highlighted fields.</Notice>}
        <section className="card grid gap-4 p-6 sm:grid-cols-2">
          <h2 className="font-bold sm:col-span-2">Event details</h2>
          <TextField className="sm:col-span-2" label="Event name" required value={f.name} onChange={(v) => set({ name: v })} error={err('name')} maxLength={150} />
          <SelectField label="Event type" value={f.type} onChange={(v) => set({ type: v })} options={EVENT_TYPES.map((t) => ({ value: t, label: t }))} />
          <SelectField label="Status" value={f.status} onChange={(v) => set({ status: v })} options={Object.entries(STATUS_LABEL).map(([value, label]) => ({ value: value as EventStatus, label }))} />
          <TextArea className="sm:col-span-2" label="Description" rows={3} value={f.description} onChange={(v) => set({ description: v })} maxLength={3000} />
        </section>
        <section className="card grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
          <h2 className="font-bold sm:col-span-2 lg:col-span-4">Dates and times</h2>
          <TextField label="Start date" type="date" value={f.startDate} onChange={(v) => set({ startDate: v })} error={err('startDate')} />
          <TextField label="End date" type="date" value={f.endDate} onChange={(v) => set({ endDate: v })} error={err('endDate')} />
          <TextField label="Start time" type="time" value={f.startTime} onChange={(v) => set({ startTime: v })} />
          <TextField label="End time" type="time" value={f.endTime} onChange={(v) => set({ endTime: v })} />
        </section>
        <section className="card grid gap-4 p-6 sm:grid-cols-2">
          <h2 className="font-bold sm:col-span-2">Venue</h2>
          <TextField label="Venue name" value={f.venueName} onChange={(v) => set({ venueName: v })} maxLength={150} />
          <TextField label="Venue location" value={f.venueLocation} onChange={(v) => set({ venueLocation: v })} maxLength={300} />
          <SelectField label="Country" value={f.country} onChange={(v) => set({ country: v })} options={COUNTRIES.map((c) => ({ value: c, label: c }))} />
          <SelectField label="Currency" value={f.currency} onChange={(v) => set({ currency: v })} options={CURRENCIES.map((c) => ({ value: c.code, label: `${c.code} — ${c.name}` }))} />
        </section>
        <section className="card grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
          <h2 className="font-bold sm:col-span-2 lg:col-span-3">Numbers</h2>
          <NumberField label="Maximum capacity" integer value={f.capacity} onChange={(v) => set({ capacity: v })} error={err('capacity')} />
          <NumberField label="Expected attendance" integer value={f.expectedAttendance} onChange={(v) => set({ expectedAttendance: v })} error={err('expectedAttendance')} />
          <NumberField label="Ticket price" suffix={sym} value={f.ticketPrice} onChange={(v) => set({ ticketPrice: v })} error={err('ticketPrice')} hint="Excl. VAT, before fees" />
          <NumberField label="Other expected revenue" suffix={sym} value={f.otherRevenue} onChange={(v) => set({ otherRevenue: v })} error={err('otherRevenue')} hint="Sponsorship, exhibitors…" />
          <NumberField label="Event budget" suffix={sym} value={f.budget} onChange={(v) => set({ budget: v })} error={err('budget')} />
          <NumberField label="Financial target" suffix={sym} value={f.financialTarget} onChange={(v) => set({ financialTarget: v })} hint="e.g. profit target" />
        </section>
        <section className="card grid gap-4 p-6">
          <h2 className="font-bold">Objectives and notes</h2>
          <TextArea label="Event objectives" rows={3} value={f.objectives} onChange={(v) => set({ objectives: v })} maxLength={3000} />
          <TextArea label="Notes" rows={3} value={f.notes} onChange={(v) => set({ notes: v })} maxLength={10000} hint="Avoid storing unnecessary personal information." />
        </section>
        <div className="flex gap-3"><button className="btn-dark" type="submit">{existing ? 'Save changes' : 'Create event'}</button><Link to={existing ? `/app/events/${existing.id}` : '/app/events'} className="btn-outline">Cancel</Link></div>
      </form>
    </div>
  );
}
