import { useMemo } from 'react';
import { countdown } from '@/engines/dates';
import { Stat, TextField, TextArea } from '@/components/ui';
import { Panel, ToolGrid, ToolProps, Unavailable, useToolOutput, useToolState } from '../framework';
import { toISODate } from '@/lib/format';

type S = { eventDate: string; eventTime: string; holidays: string };
const D: S = { eventDate: '', eventTime: '', holidays: '' };

export default function EventCountdownCalculator({ ctx }: ToolProps) {
  const { fmt, today } = ctx;
  const [s, set, ctl] = useToolState<S>(ctx, D, (p) => ({ eventDate: p.startDate, eventTime: p.startTime }));
  const holidays = s.holidays.split(/[\s,]+/).filter((h) => /^\d{4}-\d{2}-\d{2}$/.test(h));
  const r = useMemo(() => (s.eventDate ? countdown({ eventDate: s.eventDate, eventTime: s.eventTime, today, holidays }) : null), [s, today]); // eslint-disable-line react-hooks/exhaustive-deps
  useToolOutput({
    saveData: () => s, reset: ctl.reset,
    loadExample: () => { const d = new Date(today); d.setDate(d.getDate() + 75); ctl.replace({ eventDate: toISODate(d), eventTime: '18:30', holidays: '' }); },
    report: () => r?.valid ? { title: 'Event Countdown', subtitle: ctx.project?.name, summary: [['Event date', fmt.date(s.eventDate)], ['Days to go', fmt.num(r.days)], ['Weeks + days', `${r.weeks} weeks ${r.remainderDays} days`], ['Working days', fmt.num(r.workingDays)], ['Weekends', fmt.num(r.weekends)]], tables: [{ title: 'Milestones', head: ['Milestone', 'Date', 'Days from today', 'Status'], rows: r.milestones.map((m) => [m.label, fmt.date(m.date), m.daysFromToday, m.passed ? 'Date passed' : 'Upcoming']) }] } : null,
  });
  return (
    <ToolGrid
      inputs={<Panel title="Your event"><div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Event date" type="date" value={s.eventDate} onChange={(v) => set({ eventDate: v })} error={r && !r.valid ? r.error : undefined} />
        <TextField label="Start time (optional)" type="time" value={s.eventTime} onChange={(v) => set({ eventTime: v })} />
        <TextArea className="sm:col-span-2" label="Bank / public holidays to exclude" hint="Dates as YYYY-MM-DD, separated by commas or new lines" rows={3} value={s.holidays} onChange={(v) => set({ holidays: v })} />
      </div></Panel>}
      results={!r ? <Unavailable>Choose your event date.</Unavailable> : !r.valid ? <Unavailable>{r.error}</Unavailable> : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Stat big tone="brand" label={r.isPast ? 'Days since event' : r.isToday ? 'Event day' : 'Days to go'} value={r.isToday ? 'Today!' : fmt.num(Math.abs(r.days))} sub={!r.isPast ? `${r.weeks} weeks and ${r.remainderDays} days` : undefined} />
            <Stat big label="Working days" value={fmt.num(r.workingDays)} sub={`Mon–Fri${holidays.length ? `, excluding ${holidays.length} holiday(s)` : ''}`} />
            <Stat label="Weekends before the event" value={fmt.num(r.weekends)} />
            <Stat label="Hours to start" value={r.hours === null ? '—' : fmt.num(Math.max(0, r.hours))} />
          </div>
          <Panel title="Typical milestones">
            <ol className="space-y-2">
              {r.milestones.map((m) => (
                <li key={m.label} className={`flex items-start justify-between gap-3 rounded-lg border px-3 py-2 text-sm ${m.passed ? 'border-slate-200 bg-lightgrey text-slate' : 'border-slate-200 bg-white'}`}>
                  <span>{m.label}</span><span className="shrink-0 text-right tabular-nums">{fmt.date(m.date)}<span className="block text-xs text-slate">{m.passed ? 'passed' : `in ${m.daysFromToday} days`}</span></span>
                </li>
              ))}
            </ol>
          </Panel>
        </>
      )}
    />
  );
}
