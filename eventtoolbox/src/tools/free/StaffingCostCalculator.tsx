import { useMemo } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { calculateStaffing, StaffRole } from '@/engines/operations';
import { IssueList, NumberField, Stat } from '@/components/ui';
import { uid } from '@/lib/format';
import { KV, Panel, ToolGrid, ToolProps, Unavailable, useCurrencySymbol, useToolOutput, useToolState } from '../framework';

type S = { roles: StaffRole[]; onCostPercent: number | null; overtimeThresholdHours: number | null; overtimeMultiplier: number | null; contingencyPercent: number | null; attendees: number | null };
const role = (r: Partial<StaffRole> = {}): StaffRole => ({ id: uid('r'), role: '', count: 1, hours: 8, rate: 0, expensesPerPerson: 0, ...r });
const D: S = { roles: [role({ role: 'Event staff' })], onCostPercent: 0, overtimeThresholdHours: 0, overtimeMultiplier: 1.5, contingencyPercent: 0, attendees: null };
const EX: S = {
  roles: [role({ role: 'Event manager', count: 1, hours: 12, rate: 30, expensesPerPerson: 25 }), role({ role: 'Stewards', count: 8, hours: 9, rate: 12.5, expensesPerPerson: 10 }), role({ role: 'Registration desk', count: 3, hours: 6, rate: 12, expensesPerPerson: 10 }), role({ role: 'AV technician', count: 2, hours: 10, rate: 25, expensesPerPerson: 15 })],
  onCostPercent: 12, overtimeThresholdHours: 8, overtimeMultiplier: 1.5, contingencyPercent: 5, attendees: 300,
};

export default function StaffingCostCalculator({ ctx }: ToolProps) {
  const { fmt } = ctx;
  const sym = useCurrencySymbol(fmt);
  const [s, set, ctl] = useToolState<S>(ctx, D, (p) => ({ attendees: p.expectedAttendance }));
  const r = useMemo(() => calculateStaffing({ roles: s.roles, onCostPercent: s.onCostPercent ?? 0, overtimeThresholdHours: s.overtimeThresholdHours ?? 0, overtimeMultiplier: s.overtimeMultiplier ?? 1, contingencyPercent: s.contingencyPercent ?? 0, attendees: s.attendees ?? 0 }), [s]);
  const errs = r.issues.filter((i) => i.level === 'error');
  const upd = (id: string, patch: Partial<StaffRole>) => set({ roles: s.roles.map((x) => (x.id === id ? { ...x, ...patch } : x)) });
  useToolOutput({
    saveData: () => s, reset: ctl.reset, loadExample: () => ctl.replace({ ...EX, roles: EX.roles.map((x) => ({ ...x, id: uid('r') })) }),
    report: () => errs.length ? null : { title: 'Staffing Cost Estimate', subtitle: ctx.project?.name, summary: [['Total staffing cost', fmt.money(r.total)], ['People', fmt.num(r.totalPeople)], ['Total hours', fmt.num(r.totalHours, 1)], ['Cost per attendee', fmt.money(r.perAttendee)], ['Average cost per hour', fmt.money(r.perHour)], ['On-costs', fmt.money(r.onCosts)], ['Contingency', fmt.money(r.contingency)]], tables: [{ title: 'By role', head: ['Role', 'People', 'Hours', 'Basic pay', 'Overtime', 'On-costs', 'Expenses', 'Total'], rows: r.roles.map((x) => [x.role, x.people, x.totalHours, fmt.money(x.basePay), fmt.money(x.overtimePay), fmt.money(x.onCosts), fmt.money(x.expenses), fmt.money(x.total)]) }], notes: ['On-cost and overtime rules are user inputs. Check employment rules for your country.'] },
  });
  return (
    <ToolGrid
      inputs={<>
        <Panel title="Roles">
          <ul className="space-y-4">
            {s.roles.map((x, i) => (
              <li key={x.id} className="rounded-xl border border-slate-200 p-3">
                <div className="flex items-end gap-2">
                  <div className="flex-1"><label className="label" htmlFor={`role-${x.id}`}>Role {i + 1}</label><input id={`role-${x.id}`} className="input" value={x.role} maxLength={100} onChange={(e) => upd(x.id, { role: e.target.value })} placeholder="e.g. Steward" /></div>
                  <button className="btn-ghost btn-sm" onClick={() => set({ roles: s.roles.filter((y) => y.id !== x.id) })} aria-label={`Remove ${x.role || 'role ' + (i + 1)}`}><Trash2 size={16} /></button>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <NumberField label="People" integer value={x.count} onChange={(v) => upd(x.id, { count: v ?? 0 })} />
                  <NumberField label="Hours each" value={x.hours} onChange={(v) => upd(x.id, { hours: v ?? 0 })} />
                  <NumberField label="Hourly rate" prefix={sym} value={x.rate} onChange={(v) => upd(x.id, { rate: v ?? 0 })} />
                  <NumberField label="Expenses each" prefix={sym} value={x.expensesPerPerson} onChange={(v) => upd(x.id, { expensesPerPerson: v ?? 0 })} />
                </div>
              </li>
            ))}
          </ul>
          <button className="btn-outline mt-4" onClick={() => set({ roles: [...s.roles, role()] })}><Plus size={16} /> Add role</button>
        </Panel>
        <Panel title="Overtime, on-costs and contingency"><div className="grid gap-4 sm:grid-cols-2">
          <NumberField label="Overtime after (hours per person)" value={s.overtimeThresholdHours} onChange={(v) => set({ overtimeThresholdHours: v })} hint="0 = no overtime" />
          <NumberField label="Overtime multiplier" suffix="×" value={s.overtimeMultiplier} onChange={(v) => set({ overtimeMultiplier: v })} />
          <NumberField label="Employer on-costs" suffix="%" value={s.onCostPercent} onChange={(v) => set({ onCostPercent: v })} hint="e.g. employer contributions, holiday pay" />
          <NumberField label="Contingency" suffix="%" value={s.contingencyPercent} onChange={(v) => set({ contingencyPercent: v })} />
          <NumberField label="Expected attendees" integer value={s.attendees} onChange={(v) => set({ attendees: v })} />
        </div></Panel>
      </>}
      results={!s.roles.length ? <Unavailable>Add at least one role.</Unavailable> : errs.length ? <IssueList issues={errs} /> : (
        <>
          <div className="grid gap-3 sm:grid-cols-2"><Stat big label="Total staffing cost" value={fmt.money(r.total)} tone="brand" /><Stat big label="Cost per attendee" value={fmt.money(r.perAttendee)} sub={`${fmt.num(r.totalPeople)} people · ${fmt.num(r.totalHours, 1)} hours`} /></div>
          <IssueList issues={r.issues} />
          <Panel title="By role"><div className="overflow-x-auto"><table className="table-etb"><thead><tr><th>Role</th><th>People</th><th>Hours</th><th>Pay</th><th>On-costs</th><th>Expenses</th><th>Total</th></tr></thead>
            <tbody>{r.roles.map((x) => <tr key={x.id}><td>{x.role}</td><td>{fmt.num(x.people)}</td><td>{fmt.num(x.totalHours, 1)}</td><td className="tabular-nums">{fmt.money(x.basePay + x.overtimePay)}</td><td className="tabular-nums">{fmt.money(x.onCosts)}</td><td className="tabular-nums">{fmt.money(x.expenses)}</td><td className="tabular-nums font-semibold">{fmt.money(x.total)}</td></tr>)}</tbody></table></div></Panel>
          <Panel title="Totals"><KV rows={[['Pay (incl. overtime)', fmt.money(r.pay)], ['On-costs', fmt.money(r.onCosts)], ['Expenses', fmt.money(r.expenses)], ['Contingency', fmt.money(r.contingency)], ['Total', fmt.money(r.total), 'strong'], ['Average cost per staff hour', fmt.money(r.perHour)]]} /></Panel>
        </>
      )}
    />
  );
}
