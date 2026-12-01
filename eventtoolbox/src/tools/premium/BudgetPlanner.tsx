import { useMemo } from 'react';
import { Plus, Trash2, Copy } from 'lucide-react';
import { BudgetItem, DEFAULT_BUDGET_CATEGORIES, outstandingFor, projectedCost, summariseBudget } from '@/engines/budget';
import { NumberField, Notice, Stat, ProgressBar } from '@/components/ui';
import { Chart, PALETTE } from '@/components/Chart';
import { uid, parseNum, toISODate } from '@/lib/format';
import { Panel, ToolProps, useCurrencySymbol, useToolOutput, useToolState } from '../framework';

type S = { items: BudgetItem[]; eventBudget: number | null };
const item = (o: Partial<BudgetItem> = {}): BudgetItem => ({ id: uid('b'), category: 'Venue', description: '', estimated: 0, actual: null, paid: 0, dueDate: '', supplier: '', notes: '', ...o });

function example(today: Date): S {
  const d = (n: number) => { const x = new Date(today); x.setDate(x.getDate() + n); return toISODate(x); };
  return {
    eventBudget: 15000,
    items: [
      item({ category: 'Venue', description: 'Main hall hire', estimated: 4000, actual: 4200, paid: 1000, dueDate: d(20), supplier: 'City Conference Centre' }),
      item({ category: 'Catering', description: 'Lunch and refreshments (250)', estimated: 5000, dueDate: d(45), supplier: 'Fresh Events Catering' }),
      item({ category: 'Equipment & AV', description: 'PA, projector and screens', estimated: 1800, actual: 1650, paid: 1650, supplier: 'SoundRight AV' }),
      item({ category: 'Marketing', description: 'Social ads and print', estimated: 900, actual: 300, paid: 300 }),
      item({ category: 'Staffing', description: 'Stewards and registration', estimated: 1200, dueDate: d(60) }),
      item({ category: 'Insurance', description: 'Public liability', estimated: 250, actual: 250, paid: 250 }),
      item({ category: 'Speakers', description: 'Speaker travel and fees', estimated: 1000, dueDate: d(-3), actual: 1000 }),
      item({ category: 'Contingency', description: 'Unallocated reserve', estimated: 750 }),
    ],
  };
}

export default function BudgetPlanner({ ctx }: ToolProps) {
  const { fmt, today } = ctx;
  const sym = useCurrencySymbol(fmt);
  const [s, set, ctl] = useToolState<S>(ctx, { items: [], eventBudget: null }, (p) => ({ items: p.budgetItems, eventBudget: p.budget }));
  const sum = useMemo(() => summariseBudget(s.items, s.eventBudget, today), [s, today]);
  const upd = (id: string, patch: Partial<BudgetItem>) => set({ items: s.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });

  useToolOutput({
    saveData: () => ({}),
    reset: () => ctl.replace({ items: [], eventBudget: null }),
    loadExample: () => ctl.replace(example(today)),
    applyLabel: 'Update the event’s budget lines and total budget (used by the event dashboard and cash flow planner)',
    applyToProject: () => ({ budgetItems: s.items, budget: s.eventBudget }),
    report: () => ({
      title: 'Event Budget', subtitle: ctx.project?.name,
      summary: [['Planned budget', fmt.money(sum.plannedBudget)], ['Total estimated', fmt.money(sum.totalEstimated)], ['Actual expenditure', fmt.money(sum.actualSpend)], ['Projected final spend', fmt.money(sum.projectedFinal)], ['Remaining budget', fmt.money(sum.remaining)], ['Budget variance', fmt.money(sum.variance)], ['Budget used (projected)', fmt.pct(sum.percentUsed)], ['Total paid', fmt.money(sum.totalPaid)], ['Outstanding payments', fmt.money(sum.outstanding)]],
      tables: [
        { title: 'Budget lines', head: ['Category', 'Description', 'Estimated', 'Actual', 'Paid', 'Outstanding', 'Due date', 'Supplier', 'Notes'], rows: s.items.map((i) => [i.category, i.description, i.estimated, i.actual ?? '', i.paid, outstandingFor(i), i.dueDate, i.supplier, i.notes]) },
        { title: 'By category', head: ['Category', 'Estimated', 'Projected', 'Paid', 'Outstanding', 'Variance'], rows: sum.categories.map((c) => [c.category, c.estimated, c.projected, c.paid, c.outstanding, c.variance]) },
      ],
      notes: sum.warnings,
    }),
  });

  const used = sum.percentUsed ?? 0;
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Planned budget" value={fmt.money(sum.plannedBudget)} sub={s.eventBudget ? 'Event budget' : 'Total of estimates'} />
        <Stat label="Projected final spend" value={fmt.money(sum.projectedFinal)} tone={sum.overBudget ? 'bad' : 'brand'} sub={`Actual so far ${fmt.money(sum.actualSpend)}`} />
        <Stat label="Remaining budget" value={fmt.money(sum.remaining)} tone={sum.remaining < 0 ? 'bad' : 'good'} sub={`Variance ${fmt.money(sum.variance)}`} />
        <Stat label="Outstanding payments" value={fmt.money(sum.outstanding)} sub={`${sum.upcoming.length} due in 30 days · ${sum.overdue.length} overdue`} tone={sum.overdue.length ? 'warn' : 'default'} />
      </div>
      <div className="card p-5">
        <div className="mb-2 flex justify-between text-sm"><span className="font-semibold">Budget used (projected)</span><span className={`tabular-nums ${used > 100 ? 'font-bold text-danger' : ''}`}>{fmt.pct(sum.percentUsed)}</span></div>
        <ProgressBar value={used} label="Percentage of budget used" />
        <div className="mt-4 max-w-xs"><NumberField label="Total event budget" prefix={sym} value={s.eventBudget} onChange={(v) => set({ eventBudget: v })} hint="Leave blank to use the total of estimates" /></div>
      </div>
      {sum.warnings.length > 0 && <Notice tone="warning" title="Budget warnings"><ul className="list-disc pl-5">{sum.warnings.map((w) => <li key={w}>{w}</li>)}</ul></Notice>}

      <Panel title={`Budget lines (${s.items.length})`}>
        <datalist id="budget-cats">{DEFAULT_BUDGET_CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
        <div className="-mx-5 overflow-x-auto px-5">
          <table className="table-etb min-w-[1100px]">
            <thead><tr><th>Category</th><th>Description</th><th>Estimated</th><th>Actual</th><th>Paid</th><th>Outstanding</th><th>Due date</th><th>Supplier</th><th>Notes</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {s.items.map((i, k) => {
                const over = i.actual !== null && i.actual > i.estimated + 0.005;
                const num = (field: 'estimated' | 'actual' | 'paid', label: string) => (
                  <input aria-label={`${label}, line ${k + 1}`} inputMode="decimal" className={`input w-28 text-right tabular-nums ${field === 'actual' && over ? 'border-danger bg-red-50' : ''}`} defaultValue={i[field] ?? ''} key={`${i.id}-${field}-${i[field]}`}
                    onBlur={(e) => { const v = parseNum(e.target.value); upd(i.id, { [field]: field === 'actual' ? (v === null ? null : Math.max(0, v)) : Math.max(0, v ?? 0) }); }} />
                );
                return (
                  <tr key={i.id}>
                    <td><input aria-label={`Category, line ${k + 1}`} list="budget-cats" className="input w-36" value={i.category} maxLength={60} onChange={(e) => upd(i.id, { category: e.target.value })} /></td>
                    <td><input aria-label={`Description, line ${k + 1}`} className="input w-48" value={i.description} maxLength={200} onChange={(e) => upd(i.id, { description: e.target.value })} /></td>
                    <td>{num('estimated', 'Estimated cost')}</td>
                    <td>{num('actual', 'Actual cost')}</td>
                    <td>{num('paid', 'Amount paid')}</td>
                    <td className="tabular-nums">{fmt.money(outstandingFor(i))}</td>
                    <td><input aria-label={`Due date, line ${k + 1}`} type="date" className="input w-40" value={i.dueDate} onChange={(e) => upd(i.id, { dueDate: e.target.value })} /></td>
                    <td><input aria-label={`Supplier, line ${k + 1}`} className="input w-40" value={i.supplier} maxLength={120} onChange={(e) => upd(i.id, { supplier: e.target.value })} /></td>
                    <td><input aria-label={`Notes, line ${k + 1}`} className="input w-40" value={i.notes} maxLength={500} onChange={(e) => upd(i.id, { notes: e.target.value })} /></td>
                    <td className="whitespace-nowrap">
                      <button className="btn-ghost btn-sm" aria-label={`Duplicate line ${k + 1}`} onClick={() => set({ items: [...s.items.slice(0, k + 1), { ...i, id: uid('b') }, ...s.items.slice(k + 1)] })}><Copy size={15} /></button>
                      <button className="btn-ghost btn-sm" aria-label={`Delete line ${k + 1}`} onClick={() => set({ items: s.items.filter((x) => x.id !== i.id) })}><Trash2 size={15} /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            {s.items.length > 0 && <tfoot><tr className="font-semibold"><td colSpan={2}>Totals</td><td className="tabular-nums">{fmt.money(sum.totalEstimated)}</td><td className="tabular-nums">{fmt.money(sum.actualSpend)}</td><td className="tabular-nums">{fmt.money(sum.totalPaid)}</td><td className="tabular-nums">{fmt.money(sum.outstanding)}</td><td colSpan={4} /></tr></tfoot>}
          </table>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-dark" onClick={() => set({ items: [...s.items, item({ category: s.items[s.items.length - 1]?.category ?? 'Venue' })] })}><Plus size={16} /> Add line</button>
          {!s.items.length && <button className="btn-outline" onClick={() => set({ items: DEFAULT_BUDGET_CATEGORIES.map((c) => item({ category: c })) })}>Start with standard categories</button>}
        </div>
        <p className="mt-3 text-xs text-slate">Amounts update when you leave a field. Actual costs above the estimate are highlighted. Remember to “Save to event” to keep changes with your project.</p>
      </Panel>

      {sum.categories.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="By category">
            <div className="overflow-x-auto"><table className="table-etb"><thead><tr><th>Category</th><th>Estimated</th><th>Projected</th><th>Variance</th></tr></thead>
              <tbody>{sum.categories.map((c) => <tr key={c.category} className={c.over ? 'bg-red-50' : ''}><td>{c.category}{c.over && <span className="ml-2 badge bg-red-100 text-red-800">Over</span>}</td><td className="tabular-nums">{fmt.money(c.estimated)}</td><td className="tabular-nums">{fmt.money(c.projected)}</td><td className={`tabular-nums ${c.variance > 0 ? 'text-red-700' : 'text-emerald-700'}`}>{fmt.money(c.variance)}</td></tr>)}</tbody></table></div>
          </Panel>
          <Panel title="Projected spend by category">
            <Chart height={280} label="Doughnut chart of projected spend by category" config={{ type: 'doughnut', data: { labels: sum.categories.map((c) => c.category), datasets: [{ data: sum.categories.map((c) => c.projected), backgroundColor: PALETTE }] } }} />
          </Panel>
        </div>
      )}
      {(sum.upcoming.length > 0 || sum.overdue.length > 0) && (
        <Panel title="Payments due">
          <ul className="divide-y divide-slate-100 text-sm">
            {[...sum.overdue, ...sum.upcoming].map((i) => (
              <li key={i.id} className="flex justify-between gap-3 py-2"><span>{i.description || i.category}{i.supplier && <span className="text-slate"> · {i.supplier}</span>}</span><span className={`shrink-0 tabular-nums ${i.daysUntilDue < 0 ? 'font-semibold text-danger' : ''}`}>{fmt.money(i.outstanding)} · {fmt.date(i.dueDate)} {i.daysUntilDue < 0 ? '(overdue)' : `(${i.daysUntilDue} days)`}</span></li>
            ))}
          </ul>
        </Panel>
      )}
      <p className="text-xs text-slate">Projected cost uses the actual cost where entered, otherwise the estimate. Total projected: {fmt.money(s.items.reduce((a, i) => a + projectedCost(i), 0))}.</p>
    </div>
  );
}
