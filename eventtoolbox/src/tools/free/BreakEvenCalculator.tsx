import { useMemo } from 'react';
import { breakEven } from '@/engines/finance';
import { NumberField, Stat, Notice } from '@/components/ui';
import { Chart, PALETTE } from '@/components/Chart';
import { KV, Panel, ToolGrid, ToolProps, Unavailable, useCurrencySymbol, useToolOutput, useToolState } from '../framework';

type S = { fixedCosts: number | null; ticketPrice: number | null; variableCost: number | null; feePercent: number | null; feeFixed: number | null; otherRevenue: number | null; capacity: number | null };
const D: S = { fixedCosts: null, ticketPrice: null, variableCost: 0, feePercent: 0, feeFixed: 0, otherRevenue: 0, capacity: null };
const EX: S = { fixedCosts: 2000, ticketPrice: 25, variableCost: 5, feePercent: 0, feeFixed: 0, otherRevenue: 0, capacity: 200 };

export default function BreakEvenCalculator({ ctx }: ToolProps) {
  const { fmt } = ctx;
  const sym = useCurrencySymbol(fmt);
  const [s, set, ctl] = useToolState<S>(ctx, D, (p) => ({ ticketPrice: p.ticketPrice, capacity: p.capacity, otherRevenue: p.otherRevenue, fixedCosts: p.budgetItems.length ? p.budgetItems.reduce((a, i) => a + (i.actual ?? i.estimated ?? 0), 0) : p.budget }));
  const neg = Object.entries(s).find(([, v]) => typeof v === 'number' && v < 0);
  const ready = s.fixedCosts !== null && s.ticketPrice !== null && !neg;
  const r = useMemo(() => (ready ? breakEven({ fixedCosts: s.fixedCosts!, ticketPrice: s.ticketPrice!, variableCostPerAttendee: s.variableCost ?? 0, feePercent: s.feePercent ?? 0, feeFixed: s.feeFixed ?? 0, otherRevenue: s.otherRevenue ?? 0, sellableCapacity: s.capacity }) : null), [s, ready]);

  const curve = useMemo(() => {
    if (!r || !r.breakEvenTickets.ok) return null;
    const max = Math.max(10, s.capacity ?? r.breakEvenTickets.value * 2);
    const pts = Array.from({ length: 11 }, (_, i) => Math.round((max * i) / 10));
    const fees = (s.ticketPrice ?? 0) * ((s.feePercent ?? 0) / 100) + (s.feeFixed ?? 0);
    return {
      pts,
      rev: pts.map((q) => q * (s.ticketPrice ?? 0) + (s.otherRevenue ?? 0)),
      cost: pts.map((q) => (s.fixedCosts ?? 0) + q * ((s.variableCost ?? 0) + fees)),
    };
  }, [r, s]);

  useToolOutput({
    saveData: () => s, reset: ctl.reset, loadExample: () => ctl.replace(EX),
    report: () => r && {
      title: 'Break-Even Analysis', subtitle: ctx.project?.name,
      summary: [['Fixed costs', fmt.money(s.fixedCosts)], ['Ticket price', fmt.money(s.ticketPrice)], ['Variable cost per attendee', fmt.money(s.variableCost)], ['Contribution per ticket', fmt.money(r.contributionPerTicket)], ['Break-even tickets', r.breakEvenTickets.ok ? fmt.num(r.breakEvenTickets.value) : 'Not achievable'], ['Break-even revenue', fmt.money(r.breakEvenRevenue)], ['Break-even % of capacity', fmt.pct(r.breakEvenPercentOfCapacity)]],
      tables: curve ? [{ title: 'Revenue and cost by tickets sold', head: ['Tickets sold', 'Revenue', 'Total cost', 'Profit'], rows: curve.pts.map((q, i) => [q, fmt.money(curve.rev[i]), fmt.money(curve.cost[i]), fmt.money(curve.rev[i] - curve.cost[i])]) }] : [],
      notes: ['All amounts exclude VAT.'],
    },
  });

  const m = (k: keyof S, label: string, hint?: string) => <NumberField label={label} hint={hint} prefix={sym} value={s[k]} onChange={(v) => set({ [k]: v } as Partial<S>)} error={typeof s[k] === 'number' && s[k]! < 0 ? 'Cannot be negative.' : undefined} />;
  return (
    <ToolGrid
      inputs={<Panel title="Your costs and price"><div className="grid gap-4 sm:grid-cols-2">
        {m('fixedCosts', 'Total fixed costs', 'Venue, insurance, marketing…')}{m('ticketPrice', 'Ticket price', 'Excluding VAT')}{m('variableCost', 'Variable cost per attendee')}{m('otherRevenue', 'Other income', 'Sponsorship, exhibitors…')}
        <NumberField label="Processing fee" suffix="%" value={s.feePercent} onChange={(v) => set({ feePercent: v })} />{m('feeFixed', 'Fee per ticket')}
        <NumberField label="Paid tickets available" integer value={s.capacity} onChange={(v) => set({ capacity: v })} hint="Optional" />
      </div></Panel>}
      results={!r ? <Unavailable>Enter fixed costs and a ticket price to calculate break-even.</Unavailable> : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Stat big label="Break-even tickets" value={r.breakEvenTickets.ok ? fmt.num(r.breakEvenTickets.value) : 'Not achievable'} tone={!r.breakEvenTickets.ok || r.exceedsCapacity ? 'bad' : 'brand'} sub={r.breakEvenPercentOfCapacity !== null ? `${fmt.pct(r.breakEvenPercentOfCapacity)} of paid capacity` : undefined} />
            <Stat big label="Contribution per ticket" value={fmt.money(r.contributionPerTicket)} tone={r.contributionPerTicket > 0 ? 'good' : 'bad'} sub="Price − fees − variable cost" />
          </div>
          {!r.breakEvenTickets.ok && <Notice tone="error">{r.breakEvenTickets.reason}</Notice>}
          {r.exceedsCapacity && <Notice tone="warning" title="Break-even is above your capacity">You would need to sell more tickets than you have. Consider raising the price, adding sponsorship or reducing costs.</Notice>}
          <Panel title="Summary"><KV rows={[['Break-even revenue (tickets)', fmt.money(r.breakEvenRevenue)], ['Fixed costs to recover after other income', fmt.money(Math.max(0, (s.fixedCosts ?? 0) - (s.otherRevenue ?? 0)))]]} /></Panel>
          {curve && <Panel title="Break-even chart"><Chart label="Line chart of revenue and total cost by tickets sold" config={{ type: 'line', data: { labels: curve.pts.map(String), datasets: [{ label: 'Revenue', data: curve.rev, borderColor: PALETTE[0], backgroundColor: PALETTE[0] }, { label: 'Total cost', data: curve.cost, borderColor: PALETTE[1], backgroundColor: PALETTE[1] }] }, options: { scales: { x: { title: { display: true, text: 'Tickets sold' } } } } }}
            table={<table className="table-etb"><thead><tr><th>Tickets</th><th>Revenue</th><th>Cost</th></tr></thead><tbody>{curve.pts.map((q, i) => <tr key={q}><td>{q}</td><td>{fmt.money(curve.rev[i])}</td><td>{fmt.money(curve.cost[i])}</td></tr>)}</tbody></table>} /></Panel>}
        </>
      )}
    />
  );
}
