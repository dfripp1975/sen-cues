import { useMemo, useState } from 'react';
import { Plus, Trash2, Copy, ArrowUp, ArrowDown, GripVertical, AlertTriangle, Lock } from 'lucide-react';
import { RunItem, durationOf, fmtDuration, findOverlaps, moveItem, retimeItem, sortRunItems, totalsByDay } from '@/engines/runsheet';
import { Checkbox, Notice, Stat } from '@/components/ui';
import { uid } from '@/lib/format';
import { Panel, ToolProps, useToolOutput, useToolState } from '../framework';

type S = { items: RunItem[] };
const item = (o: Partial<RunItem> = {}): RunItem => ({ id: uid('rs'), day: 1, phase: 'live', start: '09:00', end: '09:30', activity: '', location: '', responsible: '', department: '', equipment: '', notes: '', status: 'planned', fixed: false, ...o });
const EX: RunItem[] = [
  item({ phase: 'setup', start: '07:00', end: '08:30', activity: 'AV load-in and sound check', location: 'Main hall', responsible: 'Sam (AV)', department: 'Production', equipment: 'PA, 2 radio mics, projector' }),
  item({ phase: 'setup', start: '07:30', end: '08:30', activity: 'Registration desk setup', location: 'Foyer', responsible: 'Priya', department: 'Front of house', equipment: 'Laptops, badges, lanyards' }),
  item({ phase: 'setup', start: '08:30', end: '08:45', activity: 'Staff briefing', location: 'Main hall', responsible: 'Alex (duty manager)', department: 'Management' }),
  item({ start: '09:00', end: '09:45', activity: 'Registration and coffee', location: 'Foyer', responsible: 'Priya', department: 'Front of house' }),
  item({ start: '09:45', end: '10:00', activity: 'Welcome', location: 'Main hall', responsible: 'Alex (duty manager)', department: 'Programme' }),
  item({ start: '10:00', end: '10:45', activity: 'Keynote', location: 'Main hall', responsible: 'Sam (AV)', department: 'Programme', fixed: true, notes: 'Live streamed — fixed time' }),
  item({ start: '10:45', end: '11:15', activity: 'Break', location: 'Foyer', responsible: 'Catering lead', department: 'Catering' }),
  item({ start: '11:15', end: '12:30', activity: 'Workshops', location: 'Rooms 1–3', responsible: 'Workshop hosts', department: 'Programme' }),
  item({ phase: 'breakdown', start: '17:00', end: '18:30', activity: 'Breakdown and load-out', location: 'Main hall', responsible: 'Sam (AV)', department: 'Production' }),
];
const PHASES: RunItem['phase'][] = ['setup', 'live', 'breakdown'];
const PHASE_LABEL = { setup: 'Setup', live: 'Live', breakdown: 'Breakdown' };

export default function RunSheet({ ctx }: ToolProps) {
  const { fmt } = ctx;
  const [s, set, ctl] = useToolState<S>(ctx, { items: [] }, (p) => ({ items: p.runSheet }));
  const [cascade, setCascade] = useState(true);
  const [dragId, setDragId] = useState<string | null>(null);
  const overlaps = useMemo(() => findOverlaps(s.items), [s.items]);
  const days = useMemo(() => totalsByDay(s.items), [s.items]);
  const upd = (id: string, patch: Partial<RunItem>) => set({ items: s.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });
  const retime = (id: string, start: string, end: string) => set({ items: retimeItem(s.items, id, start, end, cascade) });
  const move = (from: number, to: number) => set({ items: moveItem(s.items, from, to) });
  const rows = (list: RunItem[]) => list.map((i) => [`Day ${i.day}`, PHASE_LABEL[i.phase], fmt.time(i.start), fmt.time(i.end), fmtDuration(durationOf(i)), i.activity, i.location, i.responsible, i.department, i.equipment, i.status, i.fixed ? 'Yes' : '', i.notes]);

  useToolOutput({
    saveData: () => ({}),
    reset: () => ctl.replace({ items: [] }),
    loadExample: () => ctl.replace({ items: EX.map((x) => ({ ...x, id: uid('rs') })) }),
    applyLabel: 'Update the event’s run-sheet (also used in generated documents)',
    applyToProject: () => ({ runSheet: s.items }),
    report: () => ({ title: 'Event Run-Sheet', subtitle: ctx.project?.name, summary: [['Items', String(s.items.length)], ['Days', String(days.length)], ['Overlaps flagged', String(overlaps.size)]], tables: [{ title: 'Run-sheet', head: ['Day', 'Phase', 'Start', 'End', 'Duration', 'Activity', 'Location', 'Responsible', 'Department', 'Equipment', 'Status', 'Fixed', 'Notes'], rows: rows(s.items) }] }),
  });

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Activities" value={s.items.length} />
        <Stat label="Days" value={days.length || '—'} sub={days.map((d) => `Day ${d.day}: ${fmt.time(d.first)}–${fmt.time(d.last)}`).join(' · ')} />
        <Stat label="Clashes" value={overlaps.size} tone={overlaps.size ? 'warn' : 'good'} sub="Same place or person at the same time" />
      </div>
      <div className="no-print flex flex-wrap items-center gap-4 rounded-xl bg-white p-3 shadow-card">
        <Checkbox label="Shift later items when a time changes" hint="Fixed-time items stay put" checked={cascade} onChange={setCascade} />
        <button className="btn-outline btn-sm" onClick={() => set({ items: sortRunItems(s.items) })}>Sort by day, phase and time</button>
      </div>
      {overlaps.size > 0 && <Notice tone="warning">Some activities overlap at the same location or with the same person. They are highlighted below.</Notice>}
      <Panel title="Running order">
        <ol className="space-y-3">
          {s.items.map((i, k) => {
            const clash = overlaps.get(i.id);
            return (
              <li key={i.id} draggable onDragStart={() => setDragId(i.id)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (dragId) move(s.items.findIndex((x) => x.id === dragId), k); setDragId(null); }}
                className={`rounded-xl border p-3 ${clash ? 'border-amber-400 bg-amber-50' : 'border-slate-200 bg-white'} ${i.status === 'cancelled' ? 'opacity-60' : ''}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <GripVertical size={18} className="no-print cursor-grab text-slate" aria-hidden="true" />
                  <span className="text-xs font-semibold uppercase text-slate">#{k + 1}</span>
                  <input aria-label={`Start time, item ${k + 1}`} type="time" className="input w-32" value={i.start} onChange={(e) => retime(i.id, e.target.value, i.end)} />
                  <span aria-hidden="true">–</span>
                  <input aria-label={`End time, item ${k + 1}`} type="time" className="input w-32" value={i.end} onChange={(e) => retime(i.id, i.start, e.target.value)} />
                  <span className="badge bg-lightgrey text-ink">{fmtDuration(durationOf(i))}</span>
                  {i.fixed && <span className="badge bg-midnight text-turquoise"><Lock size={11} /> Fixed</span>}
                  <div className="no-print ml-auto flex gap-1">
                    <button className="btn-ghost btn-sm" aria-label={`Move item ${k + 1} up`} disabled={k === 0} onClick={() => move(k, k - 1)}><ArrowUp size={15} /></button>
                    <button className="btn-ghost btn-sm" aria-label={`Move item ${k + 1} down`} disabled={k === s.items.length - 1} onClick={() => move(k, k + 1)}><ArrowDown size={15} /></button>
                    <button className="btn-ghost btn-sm" aria-label={`Duplicate item ${k + 1}`} onClick={() => set({ items: [...s.items.slice(0, k + 1), { ...i, id: uid('rs') }, ...s.items.slice(k + 1)] })}><Copy size={15} /></button>
                    <button className="btn-ghost btn-sm" aria-label={`Delete item ${k + 1}`} onClick={() => set({ items: s.items.filter((x) => x.id !== i.id) })}><Trash2 size={15} /></button>
                  </div>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  <input aria-label={`Activity, item ${k + 1}`} className="input lg:col-span-2" placeholder="Activity" value={i.activity} maxLength={150} onChange={(e) => upd(i.id, { activity: e.target.value })} />
                  <input aria-label={`Location, item ${k + 1}`} className="input" placeholder="Location" value={i.location} maxLength={100} onChange={(e) => upd(i.id, { location: e.target.value })} />
                  <input aria-label={`Responsible, item ${k + 1}`} className="input" placeholder="Responsible" value={i.responsible} maxLength={100} onChange={(e) => upd(i.id, { responsible: e.target.value })} />
                  <input aria-label={`Department, item ${k + 1}`} className="input" placeholder="Department" value={i.department} maxLength={80} onChange={(e) => upd(i.id, { department: e.target.value })} />
                  <input aria-label={`Equipment, item ${k + 1}`} className="input" placeholder="Equipment" value={i.equipment} maxLength={200} onChange={(e) => upd(i.id, { equipment: e.target.value })} />
                  <input aria-label={`Notes, item ${k + 1}`} className="input lg:col-span-2" placeholder="Notes" value={i.notes} maxLength={500} onChange={(e) => upd(i.id, { notes: e.target.value })} />
                  <select aria-label={`Day, item ${k + 1}`} className="input" value={i.day} onChange={(e) => upd(i.id, { day: Number(e.target.value) })}>{Array.from({ length: 10 }, (_, d) => <option key={d} value={d + 1}>Day {d + 1}</option>)}</select>
                  <select aria-label={`Phase, item ${k + 1}`} className="input" value={i.phase} onChange={(e) => upd(i.id, { phase: e.target.value as RunItem['phase'] })}>{PHASES.map((p) => <option key={p} value={p}>{PHASE_LABEL[p]}</option>)}</select>
                  <select aria-label={`Status, item ${k + 1}`} className="input" value={i.status} onChange={(e) => upd(i.id, { status: e.target.value as RunItem['status'] })}><option value="planned">Planned</option><option value="confirmed">Confirmed</option><option value="done">Done</option><option value="cancelled">Cancelled</option></select>
                  <div className="flex items-center"><Checkbox label="Fixed time" checked={i.fixed} onChange={(v) => upd(i.id, { fixed: v })} /></div>
                </div>
                {clash && <p className="mt-2 flex items-start gap-1 text-xs text-amber-900"><AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" /> Overlaps with: {clash.join('; ')}</p>}
              </li>
            );
          })}
        </ol>
        <div className="no-print mt-4 flex flex-wrap gap-2">
          <button className="btn-dark" onClick={() => { const last = s.items[s.items.length - 1]; const st = last?.end ?? '09:00'; const [h, m] = st.split(':').map(Number); const e = `${String(Math.min(23, h + (m + 30 >= 60 ? 1 : 0))).padStart(2, '0')}:${String((m + 30) % 60).padStart(2, '0')}`; set({ items: [...s.items, item({ day: last?.day ?? 1, phase: last?.phase ?? 'live', start: st, end: e })] }); }}><Plus size={16} /> Add activity</button>
        </div>
        <p className="mt-3 text-xs text-slate">Drag rows to reorder, or use the arrow buttons. Times ending before they start are treated as running past midnight.</p>
      </Panel>
    </div>
  );
}
