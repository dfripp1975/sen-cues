import { useMemo } from 'react';
import { calculateCatering } from '@/engines/operations';
import { Checkbox, IssueList, NumberField, Stat, Notice } from '@/components/ui';
import { Chart, PALETTE } from '@/components/Chart';
import { KV, Panel, ToolGrid, ToolProps, Unavailable, useCurrencySymbol, useToolOutput, useToolState } from '../framework';

type S = { guests: number | null; foodPerHead: number | null; drinksPerHead: number | null; overagePercent: number | null; staffCount: number | null; staffHours: number | null; staffRate: number | null; equipmentHire: number | null; deliveryAndSetup: number | null; serviceChargePercent: number | null; vatPercent: number | null; pricesIncludeVat: boolean };
const D: S = { guests: null, foodPerHead: null, drinksPerHead: 0, overagePercent: 0, staffCount: 0, staffHours: 0, staffRate: 0, equipmentHire: 0, deliveryAndSetup: 0, serviceChargePercent: 0, vatPercent: 20, pricesIncludeVat: true };
const EX: S = { guests: 100, foodPerHead: 20, drinksPerHead: 5, overagePercent: 0, staffCount: 4, staffHours: 6, staffRate: 12.5, equipmentHire: 200, deliveryAndSetup: 100, serviceChargePercent: 10, vatPercent: 20, pricesIncludeVat: false };

export default function CateringCostCalculator({ ctx }: ToolProps) {
  const { fmt } = ctx;
  const sym = useCurrencySymbol(fmt);
  const [s, set, ctl] = useToolState<S>(ctx, D, (p) => ({ guests: p.expectedAttendance }));
  const ready = s.guests !== null && s.foodPerHead !== null;
  const r = useMemo(() => ready ? calculateCatering({ guests: s.guests!, foodPerHead: s.foodPerHead!, drinksPerHead: s.drinksPerHead ?? 0, overagePercent: s.overagePercent ?? 0, staffCount: s.staffCount ?? 0, staffHours: s.staffHours ?? 0, staffRate: s.staffRate ?? 0, equipmentHire: s.equipmentHire ?? 0, deliveryAndSetup: s.deliveryAndSetup ?? 0, serviceChargePercent: s.serviceChargePercent ?? 0, vatPercent: s.vatPercent ?? 0, pricesIncludeVat: s.pricesIncludeVat }) : null, [s, ready]);
  const errs = r?.issues.filter((i) => i.level === 'error') ?? [];
  const lines = r ? ([['Food', r.food], ['Drinks', r.drinks], ['Staff', r.staff], ['Equipment hire', r.equipment], ['Delivery & setup', r.delivery], ['Service charge', r.serviceCharge], ['VAT', r.vat]] as [string, number][]) : [];
  useToolOutput({
    saveData: () => s, reset: ctl.reset, loadExample: () => ctl.replace(EX),
    report: () => r && !errs.length ? { title: 'Catering Cost Estimate', subtitle: ctx.project?.name, summary: [['Guests', fmt.num(s.guests)], ['Total catering cost', fmt.money(r.total)], ['Cost per head', fmt.money(r.perHead)]], tables: [{ title: 'Cost breakdown', head: ['Item', 'Cost'], rows: lines.map(([k, v]) => [k, fmt.money(v)]) }], notes: ['Quantities, prices and dietary/allergen information must be confirmed with your caterer.'] } : null,
  });
  const m = (k: keyof S, label: string, hint?: string) => <NumberField label={label} hint={hint} prefix={sym} value={s[k] as number | null} onChange={(v) => set({ [k]: v } as Partial<S>)} />;
  return (
    <ToolGrid
      inputs={<>
        <Panel title="Guests and menu"><div className="grid gap-4 sm:grid-cols-2"><NumberField label="Guests" integer value={s.guests} onChange={(v) => set({ guests: v })} error={errs.find((e) => e.field === 'guests')?.message} />{m('foodPerHead', 'Food per head')}{m('drinksPerHead', 'Drinks per head')}<NumberField label="Food overage" suffix="%" value={s.overagePercent} onChange={(v) => set({ overagePercent: v })} hint="Extra food ordered" /></div></Panel>
        <Panel title="Staff, hire and delivery"><div className="grid gap-4 sm:grid-cols-3"><NumberField label="Catering staff" integer value={s.staffCount} onChange={(v) => set({ staffCount: v })} /><NumberField label="Hours each" value={s.staffHours} onChange={(v) => set({ staffHours: v })} />{m('staffRate', 'Hourly rate')}</div><div className="mt-4 grid gap-4 sm:grid-cols-2">{m('equipmentHire', 'Equipment hire')}{m('deliveryAndSetup', 'Delivery & setup')}</div></Panel>
        <Panel title="Service charge and VAT"><div className="grid gap-4 sm:grid-cols-2"><NumberField label="Service charge" suffix="%" value={s.serviceChargePercent} onChange={(v) => set({ serviceChargePercent: v })} hint="On food and drink" /><NumberField label="VAT rate" suffix="%" value={s.vatPercent} onChange={(v) => set({ vatPercent: v })} /></div><div className="mt-4"><Checkbox label="My prices already include VAT" checked={s.pricesIncludeVat} onChange={(v) => set({ pricesIncludeVat: v })} /></div></Panel>
      </>}
      results={!r ? <Unavailable>Enter the number of guests and food cost per head.</Unavailable> : errs.length ? <IssueList issues={errs} /> : (
        <>
          <div className="grid gap-3 sm:grid-cols-2"><Stat big label="Total catering cost" value={fmt.money(r.total)} tone="brand" /><Stat big label="Cost per head" value={fmt.money(r.perHead)} /></div>
          <Panel title="Breakdown"><KV rows={[...lines.map(([k, v]) => [k, fmt.money(v)] as [string, string]), ['Total', fmt.money(r.total), 'strong']]} /></Panel>
          <Panel title="Where the money goes"><Chart label="Doughnut chart of catering cost breakdown" config={{ type: 'doughnut', data: { labels: lines.filter(([, v]) => v > 0).map(([k]) => k), datasets: [{ data: lines.filter(([, v]) => v > 0).map(([, v]) => v), backgroundColor: PALETTE }] } }} height={220} /></Panel>
          <Notice tone="warning">Always confirm dietary and allergen information directly with your caterer.</Notice>
        </>
      )}
    />
  );
}
