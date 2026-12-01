import { useMemo } from 'react';
import { Plus, Trash2, Download } from 'lucide-react';
import { cashFlow, CashItem } from '@/engines/cashflow';
import { outstandingFor } from '@/engines/budget';
import { IssueList, NumberField, Segmented, Stat, useToast } from '@/components/ui';
import { Chart, PALETTE } from '@/components/Chart';
import { uid, parseNum, toISODate } from '@/lib/format';
import { Panel, ToolProps, useCurrencySymbol, useToolOutput, useToolState } from '../framework';

type S = { items: CashItem[]; opening: number | null; granularity: 'week' | 'month' };
const D: S = { items: [], opening: 0, granularity: 'week' };
const ci = (o: Partial<CashItem> = {}): CashItem => ({ id: uid('c'), date: '', description: '', type: 'out', amount: 0, status: 'expected', ...o });

export default function CashFlowPlanner({ ctx }: ToolProps) {
  const { fmt, today } = ctx;
  const sym = useCurrencySymbol(fmt);
  const toast = useToast();
  const [s, set, ctl] = useToolState<S>(ctx, D, (p) => ({ items: p.cashItems }));
  const r = useMemo(() => cashFlow(s.items, s.opening ?? 0, s.granularity), [s]);
  const upd = (id: string, patch: Partial<CashItem>) => set({ items: s.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });
  const fromBudget = () => {
    const b = ctx.project?.budgetItems.filter((i) => outstandingFor(i) > 0 && i.dueDate) ?? [];
    if (!b.length) return toast('No unpaid budget lines with due dates in this event’s budget.', 'info');
    const existing = new Set(s.items.map((i) => i.description));
    const add = b.filter((i) => !existing.has(`Budget: ${i.description || i.category}`)).map((i) => ci({ date: i.dueDate, description: `Budget: ${i.description || i.category}`, amount: outstandingFor(i), type: 'out' }));
    set({ items: [...s.items, ...add] });
    toast(`Added ${add.length} payment(s) from the budget`);
  };
  useToolOutput({
    saveData: () => ({ opening: s.opening, granularity: s.granularity }),
    reset: () => ctl.replace(D),
    loadExample: () => {
      const d = (n: number) => { const x = new Date(today); x.setDate(x.getDate() + n); return toISODate(x); };
      ctl.replace({ opening: 1500, granularity: 'week', items: [
        ci({ date: d(3), description: 'Venue deposit', amount: 2000, status: 'confirmed' }), ci({ date: d(10), description: 'Sponsor payment', type: 'in', amount: 2500, status: 'confirmed' }),
        ci({ date: d(14), description: 'AV deposit', amount: 600 }), ci({ date: d(28), description: 'Early ticket payout', type: 'in', amount: 3200 }),
        ci({ date: d(42), description: 'Catering balance', amount: 4800 }), ci({ date: d(45), description: 'Venue balance', amount: 2200 }),
        ci({ date: d(52), description: 'Final ticket payout', type: 'in', amount: 6100 }), ci({ date: d(56), description: 'Staff wages', amount: 1400 }),
      ] });
    },
    applyLabel: 'Update the event’s cash flow items',
    applyToProject: () => ({ cashItems: s.items }),
    report: () => ({
      title: 'Event Cash Flow', subtitle: ctx.project?.name,
      summary: [['Opening balance', fmt.money(s.opening)], ['Total in', fmt.money(r.totalIn)], ['Total out', fmt.money(r.totalOut)], ['Closing balance', fmt.money(r.closingBalance)], ['Lowest balance', `${fmt.money(r.lowestBalance)}${r.lowestDate ? ' on ' + fmt.date(r.lowestDate) : ''}`], ['First negative date', r.firstNegativeDate ? (r.firstNegativeDate === 'opening' ? 'Opening balance' : fmt.date(r.firstNegativeDate)) : 'None']],
      tables: [{ title: 'Periods', head: ['Period', 'Money in', 'Money out', 'Net', 'Closing balance'], rows: r.periods.map((p) => [p.label, p.inflow, p.outflow, p.net, p.closing]) }, { title: 'Items', head: ['Date', 'Description', 'Type', 'Amount', 'Status'], rows: [...s.items].sort((a, b) => a.date.localeCompare(b.date)).map((i) => [i.date, i.description, i.type === 'in' ? 'Money in' : 'Money out', i.amount, i.status]) }],
    }),
  });
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Money in" value={fmt.money(r.totalIn)} tone="good" />
        <Stat label="Money out" value={fmt.money(r.totalOut)} />
        <Stat label="Closing balance" value={fmt.money(r.closingBalance)} tone={r.closingBalance >= 0 ? 'brand' : 'bad'} />
        <Stat label="Lowest balance" value={fmt.money(r.lowestBalance)} tone={r.lowestBalance < 0 ? 'bad' : 'default'} sub={r.lowestDate ? fmt.date(r.lowestDate) : undefined} />
      </div>
      <IssueList issues={r.issues} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)]">
        <Panel title="Money in and out">
          <div className="mb-4 flex flex-wrap items-end gap-4"><div className="w-48"><NumberField label="Opening balance" prefix={sym} value={s.opening} onChange={(v) => set({ opening: v })} /></div>
            <button className="btn-outline btn-sm" onClick={fromBudget} disabled={!ctx.project}><Download size={15} /> Import budget payments</button></div>
          <ul className="space-y-3">
            {[...s.items].sort((a, b) => (a.date || '9').localeCompare(b.date || '9')).map((i) => (
              <li key={i.id} className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-[130px_1fr_110px_110px_auto]">
                <input aria-label="Date" type="date" className="input" value={i.date} onChange={(e) => upd(i.id, { date: e.target.value })} />
                <input aria-label="Description" className="input" value={i.description} maxLength={150} placeholder="Description" onChange={(e) => upd(i.id, { description: e.target.value })} />
                <select aria-label="Type" className="input" value={i.type} onChange={(e) => upd(i.id, { type: e.target.value as CashItem['type'] })}><option value="out">Money out</option><option value="in">Money in</option></select>
                <input aria-label="Amount" inputMode="decimal" className="input text-right" defaultValue={i.amount} key={`${i.id}-${i.amount}`} onBlur={(e) => upd(i.id, { amount: Math.abs(parseNum(e.target.value) ?? 0) })} />
                <button className="btn-ghost btn-sm" aria-label={`Delete ${i.description || 'item'}`} onClick={() => set({ items: s.items.filter((x) => x.id !== i.id) })}><Trash2 size={15} /></button>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex gap-2"><button className="btn-dark btn-sm" onClick={() => set({ items: [...s.items, ci({ date: toISODate(today) })] })}><Plus size={15} /> Money out</button><button className="btn-outline btn-sm" onClick={() => set({ items: [...s.items, ci({ date: toISODate(today), type: 'in' })] })}><Plus size={15} /> Money in</button></div>
        </Panel>
        <Panel title="Running balance">
          <Segmented label="View by" value={s.granularity} onChange={(v) => set({ granularity: v })} options={[{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} />
          {r.periods.length > 0 && (
            <div className="mt-4">
              <Chart height={260} label="Bar and line chart of cash in, cash out and closing balance per period" config={{ type: 'bar', data: { labels: r.periods.map((p) => p.label), datasets: [
                { type: 'line', label: 'Closing balance', data: r.periods.map((p) => p.closing), borderColor: PALETTE[1], backgroundColor: PALETTE[1] },
                { label: 'Money in', data: r.periods.map((p) => p.inflow), backgroundColor: PALETTE[0] },
                { label: 'Money out', data: r.periods.map((p) => -p.outflow), backgroundColor: PALETTE[3] },
              ] } } as never} />
              <div className="mt-4 overflow-x-auto"><table className="table-etb"><thead><tr><th>Period</th><th>In</th><th>Out</th><th>Balance</th></tr></thead>
                <tbody>{r.periods.map((p) => <tr key={p.start} className={p.closing < 0 ? 'bg-red-50' : ''}><td>{p.label}</td><td className="tabular-nums">{fmt.money(p.inflow)}</td><td className="tabular-nums">{fmt.money(p.outflow)}</td><td className={`tabular-nums font-semibold ${p.closing < 0 ? 'text-danger' : ''}`}>{fmt.money(p.closing)}</td></tr>)}</tbody></table></div>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
