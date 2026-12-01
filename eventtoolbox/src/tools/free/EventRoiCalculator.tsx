import { useMemo } from 'react';
import { calculateRoi } from '@/engines/finance';
import { IssueList, NumberField, Stat } from '@/components/ui';
import { KV, Panel, ToolGrid, ToolProps, Unavailable, useCurrencySymbol, useToolOutput, useToolState } from '../framework';

type S = { totalInvestment: number | null; directRevenue: number | null; leads: number | null; valuePerLead: number | null; otherValue: number | null; attendees: number | null };
const D: S = { totalInvestment: null, directRevenue: null, leads: 0, valuePerLead: 0, otherValue: 0, attendees: null };
const EX: S = { totalInvestment: 10000, directRevenue: 8000, leads: 50, valuePerLead: 100, otherValue: 0, attendees: 200 };

export default function EventRoiCalculator({ ctx }: ToolProps) {
  const { fmt } = ctx;
  const sym = useCurrencySymbol(fmt);
  const [s, set, ctl] = useToolState<S>(ctx, D, (p) => ({ attendees: p.expectedAttendance, totalInvestment: p.budgetItems.length ? p.budgetItems.reduce((a, i) => a + (i.actual ?? i.estimated ?? 0), 0) : p.budget }));
  const ready = s.totalInvestment !== null;
  const r = useMemo(() => (ready ? calculateRoi({ totalInvestment: s.totalInvestment!, directRevenue: s.directRevenue ?? 0, leads: s.leads ?? 0, valuePerLead: s.valuePerLead ?? 0, otherValue: s.otherValue ?? 0, attendees: s.attendees ?? 0 }) : null), [s, ready]);
  const errs = r?.issues.filter((i) => i.level === 'error') ?? [];
  useToolOutput({
    saveData: () => s, reset: ctl.reset, loadExample: () => ctl.replace(EX),
    report: () => r && !errs.length ? { title: 'Event ROI', subtitle: ctx.project?.name, summary: [['Total cost', fmt.money(s.totalInvestment)], ['Total return', fmt.money(r.totalReturn)], ['Net return', fmt.money(r.netReturn)], ['ROI', fmt.pct(r.roiPercent)], ['ROI on direct revenue only', fmt.pct(r.directOnlyRoi)], ['Return per unit spent', r.returnPerPound === null ? '—' : r.returnPerPound.toFixed(2)], ['Cost per attendee', fmt.money(r.costPerAttendee)], ['Cost per lead', fmt.money(r.costPerLead)]], tables: [], notes: ['Lead value and other value are estimates entered by the user.'] } : null,
  });
  const m = (k: keyof S, label: string, hint?: string) => <NumberField label={label} hint={hint} prefix={sym} value={s[k]} onChange={(v) => set({ [k]: v } as Partial<S>)} />;
  return (
    <ToolGrid
      inputs={<Panel title="Investment and returns"><div className="grid gap-4 sm:grid-cols-2">
        {m('totalInvestment', 'Total event cost', 'Include staff time if you want a full picture')}{m('directRevenue', 'Direct revenue', 'Tickets, sponsorship, sales')}
        <NumberField label="Qualified leads" integer value={s.leads} onChange={(v) => set({ leads: v })} />{m('valuePerLead', 'Value per lead', 'Deal value × conversion rate')}
        {m('otherValue', 'Other attributable value')}<NumberField label="Attendees" integer value={s.attendees} onChange={(v) => set({ attendees: v })} />
      </div></Panel>}
      results={!r ? <Unavailable>Enter the total event cost to calculate ROI.</Unavailable> : errs.length ? <IssueList issues={errs} /> : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Stat big label="Return on investment" value={fmt.pct(r.roiPercent)} tone={(r.roiPercent ?? 0) >= 0 ? 'good' : 'bad'} sub={`Net return ${fmt.money(r.netReturn)}`} />
            <Stat big label="ROI on direct revenue only" value={fmt.pct(r.directOnlyRoi)} sub="Excludes estimated lead and other value" />
          </div>
          <IssueList issues={r.issues.filter((i) => i.level !== 'error')} />
          <Panel title="Breakdown"><KV rows={[['Total return', fmt.money(r.totalReturn)], ['Value from leads', fmt.money((s.leads ?? 0) * (s.valuePerLead ?? 0))], ['Return per 1 spent', r.returnPerPound === null ? '—' : `${sym}${r.returnPerPound.toFixed(2)}`], ['Cost per attendee', fmt.money(r.costPerAttendee)], ['Cost per lead', fmt.money(r.costPerLead)]]} /></Panel>
        </>
      )}
    />
  );
}
