import { useMemo, useState } from 'react';
import { Plus, Trash2, AlertTriangle } from 'lucide-react';
import { analyseTasks, Task, TaskStatus } from '@/engines/tasks';
import { Notice, ProgressBar, SelectField, Stat } from '@/components/ui';
import { uid, toISODate, parseISODate } from '@/lib/format';
import { daysBetween } from '@/engines/dates';
import { Panel, ToolProps, useToolOutput, useToolState } from '../framework';

type S = { tasks: Task[] };
const STATUS: Record<TaskStatus, string> = { todo: 'To do', in_progress: 'In progress', blocked: 'Blocked', done: 'Done' };
const task = (o: Partial<Task> = {}): Task => ({ id: uid('t'), title: '', workstream: 'General', owner: '', start: '', due: '', status: 'todo', priority: 'medium', dependsOn: [], notes: '', ...o });

export default function ProjectPlanner({ ctx }: ToolProps) {
  const { fmt, today } = ctx;
  const [s, set, ctl] = useToolState<S>(ctx, { tasks: [] }, (p) => ({ tasks: p.tasks }));
  const [filter, setFilter] = useState<string>('open');
  const [ws, setWs] = useState<string>('all');
  const a = useMemo(() => analyseTasks(s.tasks, today), [s.tasks, today]);
  const workstreams = [...new Set(s.tasks.map((t) => t.workstream || 'General'))].sort();
  const upd = (id: string, patch: Partial<Task>) => set({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
  const overdue = new Set(a.overdue.map((t) => t.id));
  const waiting = new Map(a.blockedByDependencies.map((b) => [b.task.id, b.waitingOn]));
  const visible = s.tasks
    .filter((t) => (filter === 'all' ? true : filter === 'open' ? t.status !== 'done' : filter === 'overdue' ? overdue.has(t.id) : t.status === filter))
    .filter((t) => ws === 'all' || (t.workstream || 'General') === ws)
    .sort((x, y) => (x.due || '9999').localeCompare(y.due || '9999'));

  // Simple timeline bars across the span of dated tasks.
  const dated = s.tasks.filter((t) => parseISODate(t.due));
  const minD = dated.length ? dated.map((t) => t.start && parseISODate(t.start) ? t.start : t.due).sort()[0] : null;
  const maxD = dated.length ? dated.map((t) => t.due).sort().slice(-1)[0] : null;
  const span = minD && maxD ? Math.max(1, daysBetween(parseISODate(minD)!, parseISODate(maxD)!)) : 1;

  useToolOutput({
    saveData: () => ({}),
    reset: () => ctl.replace({ tasks: [] }),
    loadExample: () => {
      const d = (n: number) => { const x = new Date(today); x.setDate(x.getDate() + n); return toISODate(x); };
      const t1 = task({ title: 'Confirm venue contract', workstream: 'Venue', owner: 'Jordan', due: d(-2), priority: 'high' });
      const t2 = task({ title: 'Arrange public liability insurance', workstream: 'Compliance', owner: 'Jordan', due: d(7), priority: 'high', status: 'in_progress' });
      const t3 = task({ title: 'Confirm programme', workstream: 'Programme', owner: 'Priya', start: d(0), due: d(14), status: 'in_progress' });
      const t4 = task({ title: 'Send attendee information pack', workstream: 'Attendees', owner: 'Priya', due: d(30), dependsOn: [t3.id] });
      const t5 = task({ title: 'Brief stewards', workstream: 'People', owner: 'Sam', due: d(40) });
      const t6 = task({ title: 'Launch ticket sales', workstream: 'Tickets', owner: 'Alex', due: d(-10), status: 'done' });
      ctl.replace({ tasks: [t1, t2, t3, t4, t5, t6] });
    },
    applyLabel: 'Update the event’s tasks (used for planning progress and deadlines on the dashboard)',
    applyToProject: () => ({ tasks: s.tasks }),
    report: () => ({
      title: 'Event Project Plan', subtitle: ctx.project?.name,
      summary: [['Tasks', String(a.total)], ['Completed', String(a.done)], ['Progress', fmt.pct(a.progressPercent, 0)], ['Overdue', String(a.overdue.length)], ['Due in 14 days', String(a.dueSoon.length)]],
      tables: [{ title: 'Tasks', head: ['Task', 'Workstream', 'Owner', 'Start', 'Due', 'Status', 'Priority', 'Depends on', 'Notes'], rows: s.tasks.map((t) => [t.title, t.workstream, t.owner, t.start, t.due, STATUS[t.status], t.priority, t.dependsOn.map((id) => s.tasks.find((x) => x.id === id)?.title ?? '').join('; '), t.notes]) },
        { title: 'Workstreams', head: ['Workstream', 'Tasks', 'Done'], rows: a.byWorkstream.map((w) => [w.workstream, w.total, w.done]) }],
      notes: a.dependencyIssues,
    }),
  });

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Progress" value={fmt.pct(a.progressPercent, 0)} tone="brand" sub={`${a.done} of ${a.total} done`} />
        <Stat label="Overdue" value={a.overdue.length} tone={a.overdue.length ? 'bad' : 'good'} />
        <Stat label="Due in 14 days" value={a.dueSoon.length} />
        <Stat label="Waiting on others" value={a.blockedByDependencies.length} tone={a.blockedByDependencies.length ? 'warn' : 'default'} />
      </div>
      {a.dependencyIssues.length > 0 && <Notice tone="warning" title="Dependency problems"><ul className="list-disc pl-5">{a.dependencyIssues.map((d) => <li key={d}>{d}</li>)}</ul></Notice>}
      {a.byWorkstream.length > 0 && <Panel title="Workstreams"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{a.byWorkstream.map((w) => <div key={w.workstream}><div className="mb-1 flex justify-between text-sm"><span>{w.workstream}</span><span className="text-slate">{w.done}/{w.total}</span></div><ProgressBar value={(w.done / w.total) * 100} label={`${w.workstream} progress`} /></div>)}</div></Panel>}
      <Panel title="Tasks">
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <div className="w-44"><SelectField label="Show" value={filter} onChange={setFilter} options={[{ value: 'open', label: 'Open tasks' }, { value: 'overdue', label: 'Overdue' }, { value: 'all', label: 'All tasks' }, ...Object.entries(STATUS).map(([v, l]) => ({ value: v, label: l }))]} /></div>
          <div className="w-44"><SelectField label="Workstream" value={ws} onChange={setWs} options={[{ value: 'all', label: 'All' }, ...workstreams.map((w) => ({ value: w, label: w }))]} /></div>
          <button className="btn-dark" onClick={() => set({ tasks: [...s.tasks, task({ workstream: ws !== 'all' ? ws : 'General' })] })}><Plus size={16} /> Add task</button>
        </div>
        <datalist id="workstreams">{['Strategy', 'Finance', 'Venue', 'Compliance', 'Programme', 'Marketing', 'Tickets', 'Catering', 'Operations', 'People', 'Attendees', 'Evaluation', ...workstreams].map((w) => <option key={w} value={w} />)}</datalist>
        {!visible.length && <p className="text-sm text-slate">No tasks match. Add tasks, or use the Event Timeline Generator to create a full plan.</p>}
        <ul className="space-y-3">
          {visible.map((t) => {
            const w = waiting.get(t.id);
            const start = t.start && parseISODate(t.start) ? t.start : t.due;
            const left = minD && start && parseISODate(start) ? (daysBetween(parseISODate(minD)!, parseISODate(start)!) / span) * 100 : 0;
            const width = minD && t.due && parseISODate(t.due) && start ? Math.max(1.5, (daysBetween(parseISODate(start)!, parseISODate(t.due)!) / span) * 100) : 0;
            return (
              <li key={t.id} className={`rounded-xl border p-3 ${overdue.has(t.id) ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-white'}`}>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr_auto]">
                  <input aria-label="Task" className={`input font-medium ${t.status === 'done' ? 'line-through text-slate' : ''}`} placeholder="Task" value={t.title} maxLength={200} onChange={(e) => upd(t.id, { title: e.target.value })} />
                  <input aria-label="Workstream" list="workstreams" className="input" value={t.workstream} maxLength={60} onChange={(e) => upd(t.id, { workstream: e.target.value })} />
                  <input aria-label="Owner" className="input" placeholder="Owner" value={t.owner} maxLength={80} onChange={(e) => upd(t.id, { owner: e.target.value })} />
                  <input aria-label="Due date" type="date" className="input" value={t.due} onChange={(e) => upd(t.id, { due: e.target.value })} />
                  <select aria-label="Status" className="input" value={t.status} onChange={(e) => upd(t.id, { status: e.target.value as TaskStatus })}>{Object.entries(STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                  <select aria-label="Priority" className="input" value={t.priority} onChange={(e) => upd(t.id, { priority: e.target.value as Task['priority'] })}><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select>
                  <button className="btn-ghost btn-sm" aria-label={`Delete ${t.title || 'task'}`} onClick={() => set({ tasks: s.tasks.filter((x) => x.id !== t.id).map((x) => ({ ...x, dependsOn: x.dependsOn.filter((d) => d !== t.id) })) })}><Trash2 size={15} /></button>
                </div>
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs font-medium text-turquoise-ink">Start date, dependencies and notes</summary>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    <div><label className="label text-xs" htmlFor={`st-${t.id}`}>Start date</label><input id={`st-${t.id}`} type="date" className="input" value={t.start} onChange={(e) => upd(t.id, { start: e.target.value })} /></div>
                    <div><label className="label text-xs" htmlFor={`dep-${t.id}`}>Depends on</label>
                      <select id={`dep-${t.id}`} multiple className="input h-24" value={t.dependsOn} onChange={(e) => upd(t.id, { dependsOn: [...e.target.selectedOptions].map((o) => o.value) })}>
                        {s.tasks.filter((x) => x.id !== t.id).map((x) => <option key={x.id} value={x.id}>{x.title || 'Untitled task'}</option>)}
                      </select></div>
                    <div><label className="label text-xs" htmlFor={`n-${t.id}`}>Notes</label><textarea id={`n-${t.id}`} className="input h-24" value={t.notes} maxLength={1000} onChange={(e) => upd(t.id, { notes: e.target.value })} /></div>
                  </div>
                </details>
                {w && <p className="mt-2 flex items-center gap-1 text-xs text-amber-900"><AlertTriangle size={13} /> Waiting on: {w.map((x) => x.title || 'Untitled').join(', ')}</p>}
                {width > 0 && <div className="mt-2 h-1.5 w-full rounded-full bg-lightgrey" aria-hidden="true"><div className={`h-full rounded-full ${t.status === 'done' ? 'bg-success' : overdue.has(t.id) ? 'bg-danger' : 'bg-turquoise-dark'}`} style={{ marginLeft: `${Math.min(98, left)}%`, width: `${Math.min(100 - left, width)}%` }} /></div>}
              </li>
            );
          })}
        </ul>
        {minD && maxD && <p className="mt-3 text-xs text-slate">Bars show each task on a timeline from {fmt.date(minD)} to {fmt.date(maxD)}.</p>}
      </Panel>
    </div>
  );
}
