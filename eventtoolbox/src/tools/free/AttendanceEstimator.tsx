import { useMemo } from 'react';
import { calculateAttendance } from '@/engines/operations';
import { IssueList, NumberField, Stat } from '@/components/ui';
import { KV, Panel, ToolGrid, ToolProps, Unavailable, useToolOutput, useToolState } from '../framework';

type S = { paidTickets: number | null; paidShowRate: number | null; freeRegistrations: number | null; freeShowRate: number | null; complimentary: number | null; compShowRate: number | null; expectedWalkIns: number | null; capacity: number | null; audienceReach: number | null; conversionPercent: number | null; remainingSalesPercent: number | null };
const D: S = { paidTickets: 0, paidShowRate: 90, freeRegistrations: 0, freeShowRate: 50, complimentary: 0, compShowRate: 75, expectedWalkIns: 0, capacity: null, audienceReach: 0, conversionPercent: 0, remainingSalesPercent: 0 };
const EX: S = { paidTickets: 200, paidShowRate: 90, freeRegistrations: 100, freeShowRate: 50, complimentary: 10, compShowRate: 80, expectedWalkIns: 12, capacity: 300, audienceReach: 0, conversionPercent: 0, remainingSalesPercent: 0 };

export default function AttendanceEstimator({ ctx }: ToolProps) {
  const { fmt } = ctx;
  const [s, set, ctl] = useToolState<S>(ctx, D, (p) => ({ capacity: p.capacity, paidTickets: p.salesRecords.length ? p.salesRecords.reduce((a, r) => a + (r.sold || 0), 0) : null }));
  const r = useMemo(() => calculateAttendance(Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v ?? 0])) as never), [s]);
  const errs = r.issues.filter((i) => i.level === 'error');
  const anything = (s.paidTickets ?? 0) + (s.freeRegistrations ?? 0) + (s.complimentary ?? 0) + (s.expectedWalkIns ?? 0) + (s.audienceReach ?? 0) > 0;
  const rows: [string, string][] = [['From paid tickets', fmt.num(r.fromPaid)], ['From free registrations', fmt.num(r.fromFree)], ['From complimentary', fmt.num(r.fromComp)], ['From future registrations', fmt.num(r.futureAttendees)], ['Walk-ins', fmt.num(r.walkIns)], ['Estimated no-shows', fmt.num(r.noShows)]];
  useToolOutput({
    saveData: () => s, reset: ctl.reset, loadExample: () => ctl.replace(EX),
    applyLabel: 'Also set the event’s expected attendance to this estimate',
    applyToProject: () => (anything && !errs.length ? { expectedAttendance: r.expected } : {}),
    report: () => anything && !errs.length ? { title: 'Attendance Estimate', subtitle: ctx.project?.name, summary: [['Expected attendance', fmt.num(r.expected)], ['Low estimate', fmt.num(r.low)], ['High estimate', fmt.num(r.high)], ['Capacity used (expected)', fmt.pct(r.capacityUsePercent)]], tables: [{ title: 'Breakdown', head: ['Source', 'People'], rows }], notes: ['Low/high is a planning range, not a statistical confidence interval. Never exceed the capacity set by your venue.'] } : null,
  });
  const n = (k: keyof S, label: string, hint?: string, pctField = false) => <NumberField label={label} hint={hint} suffix={pctField ? '%' : undefined} integer={!pctField} value={s[k]} onChange={(v) => set({ [k]: v } as Partial<S>)} error={errs.find((e) => e.field === k)?.message} />;
  return (
    <ToolGrid
      inputs={<>
        <Panel title="Bookings so far"><div className="grid gap-4 sm:grid-cols-2">{n('paidTickets', 'Paid tickets sold')}{n('paidShowRate', 'Paid show-up rate', undefined, true)}{n('freeRegistrations', 'Free registrations')}{n('freeShowRate', 'Free show-up rate', 'Often much lower than paid', true)}{n('complimentary', 'Complimentary guests')}{n('compShowRate', 'Complimentary show-up rate', undefined, true)}{n('expectedWalkIns', 'Expected walk-ins')}{n('capacity', 'Venue capacity')}</div></Panel>
        <Panel title="Still to come (optional)"><div className="grid gap-4 sm:grid-cols-3">{n('audienceReach', 'Audience reach', 'People your marketing will reach')}{n('conversionPercent', 'Conversion to booking', undefined, true)}{n('remainingSalesPercent', 'Share still to happen', 'Of that conversion', true)}</div></Panel>
      </>}
      results={!anything ? <Unavailable>Enter your bookings so far to estimate attendance.</Unavailable> : errs.length ? <IssueList issues={errs} /> : (
        <>
          <div className="grid gap-3 sm:grid-cols-3"><Stat label="Low" value={fmt.num(r.low)} /><Stat big label="Expected" value={fmt.num(r.expected)} tone="brand" sub={r.capacityUsePercent !== null ? `${fmt.pct(r.capacityUsePercent)} of capacity` : undefined} /><Stat label="High" value={fmt.num(r.high)} tone={r.overCapacity ? 'warn' : 'default'} /></div>
          <IssueList issues={r.issues} />
          <Panel title="Breakdown"><KV rows={rows} /></Panel>
          <p className="text-xs text-slate">Use the expected figure for catering and staffing. Make sure the high figure stays within the capacity your venue sets for your layout.</p>
        </>
      )}
    />
  );
}
