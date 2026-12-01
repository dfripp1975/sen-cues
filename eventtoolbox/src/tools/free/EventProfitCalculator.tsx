import { useMemo } from 'react';
import { calculateProfit, ProfitInput, ProfitResult, ProfitSnapshot } from '@/engines/finance';
import { projectedCost, BudgetItem } from '@/engines/budget';
import { IssueList, NumberField, Stat } from '@/components/ui';
import { Chart, PALETTE } from '@/components/Chart';
import { KV, Panel, ToolGrid, ToolProps, Unavailable, tone, useCurrencySymbol, useToolOutput, useToolState } from '../framework';

type S = {
  capacity: number | null; attendancePercent: number | null; ticketPrice: number | null; complimentary: number | null;
  sponsorship: number | null; exhibitor: number | null; merchandise: number | null; foodBeverage: number | null; otherRevenue: number | null;
  venue: number | null; marketing: number | null; staffing: number | null; catering: number | null; equipment: number | null;
  entertainment: number | null; insurance: number | null; fixedOther: number | null; otherExpenses: number | null;
  feePercent: number | null; feeFixed: number | null; variableCostPerAttendee: number | null; contingencyPercent: number | null;
  conservativePercent: number | null; optimisticPercent: number | null;
};

const D: S = {
  capacity: null, attendancePercent: 80, ticketPrice: null, complimentary: 0, sponsorship: null, exhibitor: null, merchandise: null,
  foodBeverage: null, otherRevenue: null, venue: null, marketing: null, staffing: null, catering: null, equipment: null, entertainment: null,
  insurance: null, fixedOther: null, otherExpenses: null, feePercent: 0, feeFixed: 0, variableCostPerAttendee: null, contingencyPercent: 0,
  conservativePercent: null, optimisticPercent: null,
};

const EXAMPLE: S = {
  ...D, capacity: 250, attendancePercent: 80, ticketPrice: 35, complimentary: 10, sponsorship: 1500, exhibitor: 800, merchandise: 300,
  foodBeverage: 0, otherRevenue: 0, venue: 2200, marketing: 800, staffing: 900, catering: 0, equipment: 650, entertainment: 500,
  insurance: 180, fixedOther: 0, otherExpenses: 150, feePercent: 2.5, feeFixed: 0.2, variableCostPerAttendee: 12, contingencyPercent: 5,
};

/** Map budget categories into the calculator's fixed-cost fields. */
function fromBudget(items: BudgetItem[]): Partial<S> {
  const out: Partial<Record<keyof S, number>> = {};
  const map: [RegExp, keyof S][] = [[/venue/i, 'venue'], [/market/i, 'marketing'], [/staff/i, 'staffing'], [/cater/i, 'catering'], [/equip|av/i, 'equipment'], [/entertain|speaker/i, 'entertainment'], [/insur/i, 'insurance']];
  for (const it of items) {
    const key = map.find(([re]) => re.test(it.category))?.[1] ?? 'fixedOther';
    out[key] = (out[key] ?? 0) + projectedCost(it);
  }
  return out;
}

export default function EventProfitCalculator({ ctx }: ToolProps) {
  const { fmt } = ctx;
  const sym = useCurrencySymbol(fmt);
  const [s, set, ctl] = useToolState<S>(ctx, D, (p) => ({
    capacity: p.capacity, ticketPrice: p.ticketPrice,
    attendancePercent: p.capacity && p.expectedAttendance ? Math.min(100, Math.round((p.expectedAttendance / p.capacity) * 1000) / 10) : null,
    otherRevenue: p.otherRevenue,
    ...(p.budgetItems.length ? fromBudget(p.budgetItems) : {}),
  }));

  const input: ProfitInput = useMemo(() => ({
    capacity: s.capacity ?? 0, attendancePercent: s.attendancePercent ?? 0, ticketPrice: s.ticketPrice ?? 0, complimentary: s.complimentary ?? 0,
    revenue: { sponsorship: s.sponsorship ?? 0, exhibitor: s.exhibitor ?? 0, merchandise: s.merchandise ?? 0, foodBeverage: s.foodBeverage ?? 0, other: s.otherRevenue ?? 0 },
    expenses: { venue: s.venue ?? 0, marketing: s.marketing ?? 0, staffing: s.staffing ?? 0, catering: s.catering ?? 0, equipment: s.equipment ?? 0, entertainment: s.entertainment ?? 0, insurance: s.insurance ?? 0, fixedOther: s.fixedOther ?? 0, other: s.otherExpenses ?? 0 },
    feePercent: s.feePercent ?? 0, feeFixed: s.feeFixed ?? 0, variableCostPerAttendee: s.variableCostPerAttendee ?? 0, contingencyPercent: s.contingencyPercent ?? 0,
    conservativePercent: s.conservativePercent, optimisticPercent: s.optimisticPercent,
  }), [s]);
  const ready = s.capacity !== null && s.ticketPrice !== null;
  const r = useMemo(() => (ready ? calculateProfit(input) : null), [input, ready]);
  const ok = r && 'expected' in r ? (r as ProfitResult) : null;
  const err = (f: string) => r?.issues.find((i) => i.field === f && i.level === 'error')?.message;

  const snapRows = (x: ProfitSnapshot): [string, string][] => [
    ['Paid attendance', fmt.num(x.paidAttendance)], ['Total attendance', fmt.num(x.totalAttendance)], ['Ticket revenue', fmt.money(x.ticketRevenue)],
    ['Additional revenue', fmt.money(x.additionalRevenue)], ['Total revenue', fmt.money(x.totalRevenue)], ['Fixed costs', fmt.money(x.fixedCosts)],
    ['Variable costs', fmt.money(x.variableCosts)], ['Processing fees', fmt.money(x.processingFees)], ['Contingency', fmt.money(x.contingency)],
    ['Total expenses', fmt.money(x.totalExpenses)], ['Profit / loss', fmt.money(x.profit)], ['Profit margin', fmt.pct(x.margin)],
  ];

  useToolOutput({
    saveData: () => s,
    reset: ctl.reset,
    loadExample: () => ctl.replace(EXAMPLE),
    applyLabel: 'Also update the event’s ticket price, capacity and expected attendance',
    applyToProject: () => ({
      ...(s.ticketPrice !== null ? { ticketPrice: s.ticketPrice } : {}),
      ...(s.capacity !== null ? { capacity: s.capacity } : {}),
      ...(ok ? { expectedAttendance: ok.expected.totalAttendance } : {}),
    }),
    report: () =>
      ok && {
        title: 'Event Profit Projection',
        subtitle: ctx.project?.name,
        summary: [
          ['Projected profit (expected)', fmt.money(ok.expected.profit)], ['Profit margin', fmt.pct(ok.expected.margin)],
          ['Break-even paid tickets', ok.breakEven.breakEvenTickets.ok ? fmt.num(ok.breakEven.breakEvenTickets.value) : 'Not achievable'],
          ['Break-even % of paid capacity', fmt.pct(ok.breakEven.breakEvenPercentOfCapacity)], ['Profit at full capacity', fmt.money(ok.fullCapacity.profit)],
        ],
        tables: [
          { title: 'Scenarios', head: ['Measure', 'Conservative', 'Expected', 'Optimistic'], rows: snapRows(ok.expected).map(([k], i) => [k, snapRows(ok.conservative)[i][1], snapRows(ok.expected)[i][1], snapRows(ok.optimistic)[i][1]]) },
          { title: 'Attendance sensitivity', head: ['Scenario', 'Profit'], rows: ok.sensitivity.map((x) => [x.label, fmt.money(x.profit)]) },
          { title: 'Price sensitivity', head: ['Ticket price', 'Profit'], rows: ok.priceSensitivity.map((x) => [fmt.money(x.price), fmt.money(x.profit)]) },
        ],
        notes: ['Ticket price is the amount received before fees, excluding VAT. VAT is not calculated. Contingency applies to fixed and variable costs. Processing fees are included only where entered.'],
      },
  });

  const money = (k: keyof S, label: string, hint?: string) => <NumberField label={label} hint={hint} prefix={sym} value={s[k]} onChange={(v) => set({ [k]: v } as Partial<S>)} error={err(k)} />;

  const chart = useMemo(() => ok && {
    type: 'bar' as const,
    data: {
      labels: ['Conservative', 'Expected', 'Optimistic', 'Full capacity'],
      datasets: [
        { label: 'Revenue', data: [ok.conservative, ok.expected, ok.optimistic, ok.fullCapacity].map((x) => x.totalRevenue), backgroundColor: PALETTE[0] },
        { label: 'Expenses', data: [ok.conservative, ok.expected, ok.optimistic, ok.fullCapacity].map((x) => x.totalExpenses), backgroundColor: PALETTE[1] },
        { label: 'Profit', data: [ok.conservative, ok.expected, ok.optimistic, ok.fullCapacity].map((x) => x.profit), backgroundColor: PALETTE[3] },
      ],
    },
  }, [ok]);

  return (
    <ToolGrid
      inputs={
        <>
          <Panel title="Attendance & tickets">
            <div className="grid gap-4 sm:grid-cols-2">
              <NumberField label="Event capacity" integer value={s.capacity} onChange={(v) => set({ capacity: v })} error={err('capacity')} hint="Maximum people, including complimentary" />
              <NumberField label="Complimentary tickets" integer value={s.complimentary} onChange={(v) => set({ complimentary: v })} error={err('complimentary')} />
              <NumberField label="Expected attendance" suffix="%" value={s.attendancePercent} onChange={(v) => set({ attendancePercent: v })} error={err('attendancePercent')} hint="Of paid tickets available" />
              {money('ticketPrice', 'Ticket price', 'Amount you receive, excl. VAT')}
              <NumberField label="Conservative scenario" suffix="%" value={s.conservativePercent} onChange={(v) => set({ conservativePercent: v })} placeholder="Auto (80% of expected)" />
              <NumberField label="Optimistic scenario" suffix="%" value={s.optimisticPercent} onChange={(v) => set({ optimisticPercent: v })} placeholder="Auto (115% of expected)" />
            </div>
          </Panel>
          <Panel title="Other revenue">
            <div className="grid gap-4 sm:grid-cols-2">
              {money('sponsorship', 'Sponsorship')}{money('exhibitor', 'Exhibitor fees')}{money('merchandise', 'Merchandise')}{money('foodBeverage', 'Food & beverage sales')}{money('otherRevenue', 'Other revenue')}
            </div>
          </Panel>
          <Panel title="Fixed costs">
            <div className="grid gap-4 sm:grid-cols-2">
              {money('venue', 'Venue hire')}{money('marketing', 'Marketing')}{money('staffing', 'Staffing')}{money('catering', 'Catering (fixed)', 'Leave blank if catering is per head')}
              {money('equipment', 'Equipment hire')}{money('entertainment', 'Entertainment')}{money('insurance', 'Insurance')}{money('fixedOther', 'Other fixed expenses')}{money('otherExpenses', 'Other expenses')}
            </div>
          </Panel>
          <Panel title="Variable costs, fees & contingency">
            <div className="grid gap-4 sm:grid-cols-2">
              {money('variableCostPerAttendee', 'Variable cost per attendee', 'e.g. catering per head, wristbands')}
              <NumberField label="Contingency" suffix="%" value={s.contingencyPercent} onChange={(v) => set({ contingencyPercent: v })} hint="Of fixed + variable costs" />
              <NumberField label="Processing fee" suffix="%" value={s.feePercent} onChange={(v) => set({ feePercent: v })} hint="Only fees you pay" />
              {money('feeFixed', 'Processing fee per ticket')}
            </div>
          </Panel>
        </>
      }
      results={
        !ready ? (
          <Unavailable>Enter a capacity and ticket price to see your projection, or choose “Load example”.</Unavailable>
        ) : !ok ? (
          <IssueList issues={r!.issues} />
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <Stat big label="Projected profit (expected)" value={fmt.money(ok.expected.profit)} tone={ok.expected.profit >= 0 ? 'good' : 'bad'} sub={`Margin ${fmt.pct(ok.expected.margin)}`} />
              <Stat big label="Break-even paid tickets" value={ok.breakEven.breakEvenTickets.ok ? fmt.num(ok.breakEven.breakEvenTickets.value) : 'Not achievable'} tone={ok.breakEven.exceedsCapacity || !ok.breakEven.breakEvenTickets.ok ? 'bad' : 'default'} sub={ok.breakEven.breakEvenTickets.ok ? `${fmt.pct(ok.breakEven.breakEvenPercentOfCapacity)} of ${fmt.num(ok.sellableCapacity)} paid tickets` : undefined} />
              <Stat label="Total projected revenue" value={fmt.money(ok.expected.totalRevenue)} />
              <Stat label="Total projected expenses" value={fmt.money(ok.expected.totalExpenses)} />
              <Stat label="Profit at full capacity" value={fmt.money(ok.fullCapacity.profit)} tone={tone(ok.fullCapacity.profit) === 'good' ? 'good' : 'bad'} />
              <Stat label="Paid / total attendance" value={`${fmt.num(ok.expected.paidAttendance)} / ${fmt.num(ok.expected.totalAttendance)}`} />
            </div>
            <IssueList issues={ok.issues} />
            <Panel title="Scenarios">
              <div className="overflow-x-auto">
                <table className="table-etb">
                  <thead><tr><th scope="col">Measure</th><th scope="col">Conservative ({fmt.pct(ok.conservative.attendancePercent)})</th><th scope="col">Expected ({fmt.pct(ok.expected.attendancePercent)})</th><th scope="col">Optimistic ({fmt.pct(ok.optimistic.attendancePercent)})</th></tr></thead>
                  <tbody>
                    {snapRows(ok.expected).map(([k], i) => (
                      <tr key={k} className={k === 'Profit / loss' ? 'font-semibold' : ''}><th scope="row" className="!bg-transparent font-medium">{k}</th>{[ok.conservative, ok.expected, ok.optimistic].map((x, j) => <td key={j} className="tabular-nums">{snapRows(x)[i][1]}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
            {chart && <Panel title="Revenue, expenses and profit"><Chart config={chart} label="Bar chart of revenue, expenses and profit in each scenario" table={<table className="table-etb"><thead><tr><th>Scenario</th><th>Revenue</th><th>Expenses</th><th>Profit</th></tr></thead><tbody>{(['conservative', 'expected', 'optimistic', 'fullCapacity'] as const).map((k) => <tr key={k}><td>{k}</td><td>{fmt.money(ok[k].totalRevenue)}</td><td>{fmt.money(ok[k].totalExpenses)}</td><td>{fmt.money(ok[k].profit)}</td></tr>)}</tbody></table>} /></Panel>}
            <Panel title="Sensitivity analysis">
              <div className="grid gap-6 sm:grid-cols-2">
                <div><h3 className="mb-2 text-sm font-semibold">Attendance</h3><KV rows={ok.sensitivity.map((x) => [x.label, fmt.money(x.profit), tone(x.profit)])} /></div>
                <div><h3 className="mb-2 text-sm font-semibold">Ticket price (expected attendance)</h3><KV rows={ok.priceSensitivity.map((x) => [fmt.money(x.price), fmt.money(x.profit), tone(x.profit)])} /></div>
              </div>
            </Panel>
            <Panel title="What is included">
              <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
                <li>Booking/processing fees: {(s.feePercent ?? 0) > 0 || (s.feeFixed ?? 0) > 0 ? `included (${fmt.pct(s.feePercent)} + ${fmt.money(s.feeFixed)} per paid ticket)` : 'not included'}.</li>
                <li>VAT: not calculated — enter VAT-exclusive figures if you are VAT registered.</li>
                <li>Contingency: {(s.contingencyPercent ?? 0) > 0 ? `${fmt.pct(s.contingencyPercent)} of fixed and variable costs (${fmt.money(ok.expected.contingency)})` : 'not included'}.</li>
                <li>Complimentary guests count towards variable costs but not ticket revenue.</li>
              </ul>
            </Panel>
          </>
        )
      }
    />
  );
}
