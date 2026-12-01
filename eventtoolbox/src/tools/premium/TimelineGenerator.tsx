import { useMemo } from 'react';
import { ListPlus } from 'lucide-react';
import { generateTimeline, EventScale } from '@/engines/timeline';
import type { Task } from '@/engines/tasks';
import { Checkbox, Notice, Segmented, Stat, TextField, useToast } from '@/components/ui';
import { uid, toISODate } from '@/lib/format';
import { updateProject } from '@/storage/repo';
import { Panel, ToolProps, Unavailable, useToolOutput, useToolState } from '../framework';

type S = { eventDate: string; startDate: string; scale: EventScale; hasTicketing: boolean; hasCatering: boolean; hasSpeakers: boolean; hasExhibitors: boolean; hasSponsors: boolean; hasAlcohol: boolean; isOutdoor: boolean; hasVolunteers: boolean };

export default function TimelineGenerator({ ctx }: ToolProps) {
  const { fmt, today } = ctx;
  const toast = useToast();
  const D: S = { eventDate: '', startDate: toISODate(today), scale: 'medium', hasTicketing: true, hasCatering: true, hasSpeakers: false, hasExhibitors: false, hasSponsors: false, hasAlcohol: false, isOutdoor: false, hasVolunteers: false };
  const [s, set, ctl] = useToolState<S>(ctx, D, (p) => ({ eventDate: p.startDate, hasAlcohol: p.docSettings.answers.alcohol, isOutdoor: p.docSettings.answers.outdoor, hasSpeakers: p.docSettings.answers.speakers, hasExhibitors: p.docSettings.answers.exhibitors, hasVolunteers: p.docSettings.answers.volunteers, hasCatering: p.docSettings.answers.food }));
  const r = useMemo(() => (s.eventDate ? generateTimeline(s) : null), [s]);
  const groups = useMemo(() => {
    const m = new Map<string, NonNullable<typeof r>['tasks']>();
    for (const t of r?.tasks ?? []) { const k = t.dueDate.slice(0, 7); m.set(k, [...(m.get(k) ?? []), t]); }
    return [...m.entries()];
  }, [r]);
  const addToPlanner = async () => {
    if (!ctx.project || !r?.valid) return;
    const existing = new Set(ctx.project.tasks.map((t) => t.title));
    const tasks: Task[] = r.tasks.filter((t) => !existing.has(t.title)).map((t) => ({ id: uid('t'), title: t.title, workstream: t.workstream, owner: '', start: '', due: t.dueDate, status: 'todo', priority: ['Compliance', 'Venue'].includes(t.workstream) ? 'high' : 'medium', dependsOn: [], notes: '' }));
    await updateProject(ctx.project.id, (p) => ({ tasks: [...p.tasks, ...tasks] }));
    toast(`${tasks.length} task(s) added to the Event Project Planner`);
  };
  useToolOutput({
    saveData: () => s, reset: ctl.reset,
    loadExample: () => { const ev = new Date(today); ev.setDate(ev.getDate() + 120); ctl.replace({ ...D, eventDate: toISODate(ev), hasSpeakers: true, hasSponsors: true, hasVolunteers: true }); },
    report: () => r?.valid ? { title: 'Event Planning Timeline', subtitle: ctx.project?.name, summary: [['Event date', fmt.date(s.eventDate)], ['Planning starts', fmt.date(s.startDate)], ['Lead time', `${r.leadWeeks.toFixed(1)} weeks`], ['Typical lead time', `${r.idealLeadWeeks.toFixed(1)} weeks`], ['Tasks', String(r.tasks.length)]], tables: [{ title: 'Timeline', head: ['Due date', 'Task', 'Workstream', 'Compressed'], rows: r.tasks.map((t) => [t.dueDate, t.title, t.workstream, t.compressed ? 'Yes' : '']) }], notes: [...r.warnings, 'Timings are typical guidance. Check statutory lead times for licences with the relevant authority.'] } : null,
  });
  const flags: [keyof S, string][] = [['hasTicketing', 'Ticketing / registration'], ['hasCatering', 'Catering'], ['hasSpeakers', 'Speakers or performers'], ['hasExhibitors', 'Exhibitors'], ['hasSponsors', 'Sponsors'], ['hasAlcohol', 'Alcohol'], ['isOutdoor', 'Outdoor'], ['hasVolunteers', 'Volunteers']];
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
      <div className="space-y-6">
        <Panel title="Your event"><div className="space-y-4">
          <TextField label="Event date" type="date" value={s.eventDate} onChange={(v) => set({ eventDate: v })} />
          <TextField label="Planning starts" type="date" value={s.startDate} onChange={(v) => set({ startDate: v })} />
          <Segmented label="Event scale" value={s.scale} onChange={(v) => set({ scale: v })} options={[{ value: 'small', label: 'Small' }, { value: 'medium', label: 'Medium' }, { value: 'large', label: 'Large' }]} />
          <fieldset><legend className="label">Your event includes</legend><div className="space-y-2">{flags.map(([k, l]) => <Checkbox key={k} label={l} checked={s[k] as boolean} onChange={(v) => set({ [k]: v } as Partial<S>)} />)}</div></fieldset>
        </div></Panel>
      </div>
      <div className="space-y-6">
        {!r ? <Unavailable>Choose your event date to generate a timeline.</Unavailable> : !r.valid ? <Unavailable>{r.error}</Unavailable> : (
          <>
            <div className="grid gap-3 sm:grid-cols-3"><Stat label="Tasks" value={r.tasks.length} /><Stat label="Lead time" value={`${r.leadWeeks.toFixed(1)} wks`} tone={r.compressionRatio < 1 ? 'warn' : 'good'} /><Stat label="Typical lead time" value={`${r.idealLeadWeeks.toFixed(1)} wks`} /></div>
            {r.warnings.map((w) => <Notice key={w} tone="warning">{w}</Notice>)}
            <div className="flex flex-wrap gap-2"><button className="btn-dark" onClick={addToPlanner} disabled={!ctx.project}><ListPlus size={16} /> Add tasks to Project Planner</button>{!ctx.project && <span className="self-center text-xs text-slate">Choose an event project to add tasks.</span>}</div>
            {groups.map(([month, tasks]) => (
              <Panel key={month} title={new Date(month + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}>
                <ol className="relative space-y-3 border-l-2 border-turquoise/40 pl-5">
                  {tasks.map((t) => (
                    <li key={t.key} className="relative">
                      <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full bg-turquoise-dark ring-4 ring-white" aria-hidden="true" />
                      <div className="flex flex-wrap items-baseline justify-between gap-2"><span className="font-medium">{t.title}</span><span className="text-sm tabular-nums text-slate">{fmt.date(t.dueDate)}</span></div>
                      <span className="text-xs text-slate">{t.workstream}{t.compressed ? ' · compressed' : ''}</span>
                    </li>
                  ))}
                </ol>
              </Panel>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
