import { useMemo } from 'react';
import { nps, reportKpis, satisfaction, variance } from '@/engines/report';
import { projectedCost } from '@/engines/budget';
import { NumberField, Stat, TextArea } from '@/components/ui';
import { Panel, ToolProps, useCurrencySymbol, useToolOutput, useToolState } from '../framework';

type N = number | null;
type S = { plannedAttendance: N; actualAttendance: N; ticketsSold: N; plannedRevenue: N; actualRevenue: N; plannedCost: N; actualCost: N; surveyInvites: N; ratings: N[]; promoters: N; passives: N; detractors: N; objectives: string; highlights: string; lessons: string; recommendations: string };
const D: S = { plannedAttendance: null, actualAttendance: null, ticketsSold: null, plannedRevenue: null, actualRevenue: null, plannedCost: null, actualCost: null, surveyInvites: null, ratings: [0, 0, 0, 0, 0], promoters: 0, passives: 0, detractors: 0, objectives: '', highlights: '', lessons: '', recommendations: '' };
const EX: S = { plannedAttendance: 250, actualAttendance: 231, ticketsSold: 248, plannedRevenue: 12000, actualRevenue: 12650, plannedCost: 9500, actualCost: 9980, surveyInvites: 231, ratings: [2, 4, 18, 52, 40], promoters: 61, passives: 37, detractors: 18, objectives: '- Sell 250 tickets: achieved 248 (99%)\n- Generate 40 qualified leads for sponsors: achieved 46', highlights: 'Keynote rated highest session. Registration took under 5 minutes for most attendees.', lessons: 'Lunch queues were long at 12:30. Room 3 was too small for the most popular workshop.', recommendations: 'Stagger lunch across two sittings. Allocate rooms by registrations, not by session type.' };

export default function PostEventReport({ ctx }: ToolProps) {
  const { fmt } = ctx;
  const sym = useCurrencySymbol(fmt);
  const [s, set, ctl] = useToolState<S>(ctx, D, (p) => ({
    plannedAttendance: p.expectedAttendance,
    ticketsSold: p.salesRecords.length ? p.salesRecords.reduce((a, r) => a + (r.sold || 0), 0) : null,
    plannedRevenue: p.ticketPrice && p.expectedAttendance ? p.ticketPrice * p.expectedAttendance + (p.otherRevenue ?? 0) : null,
    plannedCost: p.budgetItems.length ? p.budgetItems.reduce((a, i) => a + i.estimated, 0) : p.budget,
    actualCost: p.budgetItems.some((i) => i.actual !== null) ? p.budgetItems.reduce((a, i) => a + projectedCost(i), 0) : null,
  }));
  const sat = useMemo(() => satisfaction(s.ratings.map((x) => x ?? 0)), [s.ratings]);
  const np = useMemo(() => nps({ promoters: s.promoters ?? 0, passives: s.passives ?? 0, detractors: s.detractors ?? 0 }), [s]);
  const k = useMemo(() => reportKpis(s, Math.max(sat.responses, np.responses)), [s, sat, np]);
  const isMoney = (l: string) => l !== 'Attendance';
  const show = (l: string, v: N) => (isMoney(l) ? fmt.money(v) : fmt.num(v));
  useToolOutput({
    saveData: () => s, reset: ctl.reset, loadExample: () => ctl.replace(EX),
    applyLabel: 'Also mark the event as completed',
    applyToProject: () => ({ status: 'completed' }),
    report: () => ({
      title: 'Post-Event Report', subtitle: ctx.project?.name,
      summary: [['Actual attendance', fmt.num(s.actualAttendance)], ['Show-up rate', fmt.pct(k.showRate)], ['Profit', fmt.money(k.profit)], ['Margin', fmt.pct(k.margin)], ['Cost per attendee', fmt.money(k.costPerAttendee)], ['Average satisfaction (1–5)', sat.mean === null ? '—' : sat.mean.toFixed(2)], ['Satisfied (4–5)', fmt.pct(sat.satisfiedPct)], ['Net Promoter Score', np.score === null ? '—' : String(np.score)], ['Survey responses', fmt.num(Math.max(sat.responses, np.responses))], ['Response rate', fmt.pct(k.responseRate)]],
      tables: [{ title: 'Plan vs actual', head: ['Measure', 'Planned', 'Actual', 'Variance', 'Variance %'], rows: k.rows.map((r) => { const v = variance(r); return [r.label, show(r.label, r.planned), show(r.label, r.actual), show(r.label, v.diff), fmt.pct(v.diffPct)]; }) },
        { title: 'Narrative', head: ['Section', 'Notes'], rows: [['Objectives', s.objectives], ['Highlights', s.highlights], ['Lessons learned', s.lessons], ['Recommendations', s.recommendations]] }],
      notes: ['Survey results reflect respondents only.'],
    }),
  });
  const n = (key: keyof S, label: string, money = false) => <NumberField label={label} prefix={money ? sym : undefined} integer={!money} value={s[key] as N} onChange={(v) => set({ [key]: v } as Partial<S>)} />;
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="space-y-6">
        <Panel title="Attendance"><div className="grid gap-4 sm:grid-cols-3">{n('plannedAttendance', 'Planned')}{n('ticketsSold', 'Tickets / registrations')}{n('actualAttendance', 'Actual')}</div></Panel>
        <Panel title="Finances"><div className="grid gap-4 sm:grid-cols-2">{n('plannedRevenue', 'Planned revenue', true)}{n('actualRevenue', 'Actual revenue', true)}{n('plannedCost', 'Planned costs', true)}{n('actualCost', 'Actual costs', true)}</div></Panel>
        <Panel title="Survey results">
          <fieldset><legend className="label">Number of responses for each satisfaction rating</legend>
            <div className="grid grid-cols-5 gap-2">{s.ratings.map((v, i) => <NumberField key={i} label={`${i + 1}★`} integer value={v} onChange={(x) => set({ ratings: s.ratings.map((y, j) => (j === i ? x : y)) })} />)}</div></fieldset>
          <fieldset className="mt-4"><legend className="label">Recommendation question (0–10)</legend>
            <div className="grid grid-cols-3 gap-2">{n('promoters', 'Promoters 9–10')}{n('passives', 'Passives 7–8')}{n('detractors', 'Detractors 0–6')}</div></fieldset>
          <div className="mt-4 max-w-[12rem]">{n('surveyInvites', 'Surveys sent')}</div>
        </Panel>
        <Panel title="Narrative"><div className="space-y-4">
          <TextArea label="Objectives and results" rows={4} value={s.objectives} onChange={(v) => set({ objectives: v })} />
          <TextArea label="Highlights" rows={3} value={s.highlights} onChange={(v) => set({ highlights: v })} />
          <TextArea label="Lessons learned" rows={3} value={s.lessons} onChange={(v) => set({ lessons: v })} />
          <TextArea label="Recommendations for next time" rows={3} value={s.recommendations} onChange={(v) => set({ recommendations: v })} />
        </div></Panel>
      </div>
      <div className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <Stat big label="Net Promoter Score" value={np.score === null ? '—' : (np.score > 0 ? '+' : '') + np.score} tone={np.score === null ? 'default' : np.score >= 0 ? 'good' : 'bad'} sub={`${fmt.num(np.responses)} responses`} />
          <Stat big label="Satisfaction" value={sat.mean === null ? '—' : `${sat.mean.toFixed(1)} / 5`} sub={sat.satisfiedPct === null ? undefined : `${fmt.pct(sat.satisfiedPct, 0)} rated 4 or 5`} />
          <Stat label="Profit" value={fmt.money(k.profit)} tone={k.profit === null ? 'default' : k.profit >= 0 ? 'good' : 'bad'} sub={k.plannedProfit !== null ? `Planned ${fmt.money(k.plannedProfit)}` : undefined} />
          <Stat label="Show-up rate" value={fmt.pct(k.showRate)} sub={`Cost per attendee ${fmt.money(k.costPerAttendee)}`} />
        </div>
        <Panel title="Plan vs actual">
          <div className="overflow-x-auto"><table className="table-etb"><thead><tr><th>Measure</th><th>Planned</th><th>Actual</th><th>Variance</th></tr></thead>
            <tbody>{k.rows.map((r) => { const v = variance(r); return <tr key={r.label}><td>{r.label}</td><td className="tabular-nums">{show(r.label, r.planned)}</td><td className="tabular-nums">{show(r.label, r.actual)}</td><td className={`tabular-nums font-semibold ${v.good === null ? '' : v.good ? 'text-emerald-700' : 'text-red-700'}`}>{v.diff === null ? '—' : `${show(r.label, v.diff)} (${fmt.pct(v.diffPct)})`}</td></tr>; })}</tbody></table></div>
        </Panel>
        {np.responses > 0 && np.responses < 30 && <p className="text-xs text-slate">With fewer than 30 responses, scores can move a lot with a few answers — report the response count alongside them.</p>}
      </div>
    </div>
  );
}
