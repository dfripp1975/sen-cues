import { useMemo } from 'react';
import { calculateTicketPricing } from '@/engines/finance';
import { IssueList, NumberField, Stat } from '@/components/ui';
import { Panel, ToolGrid, ToolProps, Unavailable, useCurrencySymbol, useToolOutput, useToolState } from '../framework';

type S = { fixedCosts: number | null; variableCost: number | null; expectedTickets: number | null; targetProfit: number | null; targetMargin: number | null; feePercent: number | null; feeFixed: number | null; vatPercent: number | null; otherRevenue: number | null };
const D: S = { fixedCosts: null, variableCost: 0, expectedTickets: null, targetProfit: 0, targetMargin: 20, feePercent: 0, feeFixed: 0, vatPercent: 0, otherRevenue: 0 };
const EX: S = { fixedCosts: 2000, variableCost: 5, expectedTickets: 200, targetProfit: 2000, targetMargin: 30, feePercent: 3, feeFixed: 0.3, vatPercent: 20, otherRevenue: 0 };

export default function TicketPricingCalculator({ ctx }: ToolProps) {
  const { fmt } = ctx;
  const sym = useCurrencySymbol(fmt);
  const [s, set, ctl] = useToolState<S>(ctx, D, (p) => ({ expectedTickets: p.expectedAttendance, otherRevenue: p.otherRevenue, targetProfit: p.financialTarget }));
  const ready = s.fixedCosts !== null && s.expectedTickets !== null;
  const r = useMemo(() => ready ? calculateTicketPricing({ fixedCosts: s.fixedCosts!, variableCostPerAttendee: s.variableCost ?? 0, expectedPaidTickets: s.expectedTickets!, targetProfit: s.targetProfit ?? 0, targetMarginPercent: s.targetMargin ?? 0, feePercent: s.feePercent ?? 0, feeFixed: s.feeFixed ?? 0, vatPercent: s.vatPercent ?? 0, otherRevenue: s.otherRevenue ?? 0 }) : null, [s, ready]);
  const show = (m: NonNullable<typeof r>['breakEvenPrice']) => (m.ok ? fmt.money(m.value.gross) : 'Not achievable');
  const sub = (m: NonNullable<typeof r>['breakEvenPrice']) => (m.ok ? ((s.vatPercent ?? 0) > 0 ? `${fmt.money(m.value.net)} excl. VAT` : 'Customer price') : m.reason);
  const errs = r?.issues.filter((i) => i.level === 'error') ?? [];

  useToolOutput({
    saveData: () => s, reset: ctl.reset, loadExample: () => ctl.replace(EX),
    applyLabel: 'Also set the event’s ticket price to the target-profit price (excl. VAT)',
    applyToProject: () => (r?.targetProfitPrice.ok ? { ticketPrice: Math.round(r.targetProfitPrice.value.net * 100) / 100 } : {}),
    report: () => r && !errs.length ? {
      title: 'Ticket Pricing', subtitle: ctx.project?.name,
      summary: [['Break-even price', show(r.breakEvenPrice)], ['Price for target profit', show(r.targetProfitPrice)], ['Price for target margin', show(r.targetMarginPrice)], ['VAT rate used', fmt.pct(s.vatPercent)], ['Expected paid tickets', fmt.num(s.expectedTickets)]],
      tables: [{ title: 'Price ladder', head: ['Customer price', 'Excl. VAT', 'Profit', 'Margin'], rows: r.ladder.map((l) => [fmt.money(l.gross), fmt.money(l.net), fmt.money(l.profit), fmt.pct(l.margin)]) }],
      notes: ['Prices shown are what the customer pays, including VAT at the rate you entered. This tool does not determine whether VAT applies to you.'],
    } : null,
  });

  const m = (k: keyof S, label: string, hint?: string) => <NumberField label={label} hint={hint} prefix={sym} value={s[k]} onChange={(v) => set({ [k]: v } as Partial<S>)} error={r?.issues.find((i) => i.field === k && i.level === 'error')?.message} />;
  return (
    <ToolGrid
      inputs={<>
        <Panel title="Costs and sales"><div className="grid gap-4 sm:grid-cols-2">{m('fixedCosts', 'Fixed costs')}{m('variableCost', 'Variable cost per attendee')}<NumberField label="Expected paid tickets" integer value={s.expectedTickets} onChange={(v) => set({ expectedTickets: v })} error={r?.issues.find((i) => i.field === 'expectedPaidTickets')?.message} hint="Realistic sales, not capacity" />{m('otherRevenue', 'Other income')}</div></Panel>
        <Panel title="Targets"><div className="grid gap-4 sm:grid-cols-2">{m('targetProfit', 'Profit target')}<NumberField label="Target margin" suffix="%" value={s.targetMargin} onChange={(v) => set({ targetMargin: v })} error={r?.issues.find((i) => i.field === 'targetMarginPercent')?.message} hint="Profit as % of ticket revenue excl. VAT" /></div></Panel>
        <Panel title="Fees and VAT"><div className="grid gap-4 sm:grid-cols-2"><NumberField label="Processing fee" suffix="%" value={s.feePercent} onChange={(v) => set({ feePercent: v })} hint="Of the price the buyer pays" />{m('feeFixed', 'Fixed fee per ticket')}<NumberField label="VAT rate" suffix="%" value={s.vatPercent} onChange={(v) => set({ vatPercent: v })} hint="0 if you do not charge VAT" /></div></Panel>
      </>}
      results={!r ? <Unavailable>Enter fixed costs and expected paid tickets.</Unavailable> : errs.length ? <IssueList issues={errs} /> : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Break-even price" value={show(r.breakEvenPrice)} sub={sub(r.breakEvenPrice)} />
            <Stat label="Price for profit target" value={show(r.targetProfitPrice)} tone="brand" sub={sub(r.targetProfitPrice)} />
            <Stat label="Price for target margin" value={show(r.targetMarginPrice)} sub={sub(r.targetMarginPrice)} />
          </div>
          <Panel title="Price ladder">
            <div className="overflow-x-auto"><table className="table-etb"><thead><tr><th>Customer price</th><th>Excl. VAT</th><th>Profit</th><th>Margin</th></tr></thead>
              <tbody>{r.ladder.map((l) => <tr key={l.gross}><td className="tabular-nums">{fmt.money(l.gross)}</td><td className="tabular-nums">{fmt.money(l.net)}</td><td className={`tabular-nums font-semibold ${l.profit >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>{fmt.money(l.profit)}</td><td className="tabular-nums">{fmt.pct(l.margin)}</td></tr>)}</tbody></table></div>
            <p className="mt-3 text-xs text-slate">Profit assumes you still sell {fmt.num(s.expectedTickets)} tickets at each price. In practice, demand usually falls as prices rise.</p>
          </Panel>
        </>
      )}
    />
  );
}
