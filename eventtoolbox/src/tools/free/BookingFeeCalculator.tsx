import { useMemo } from 'react';
import { calculateBookingFees } from '@/engines/finance';
import { IssueList, NumberField, Segmented, Stat } from '@/components/ui';
import { KV, Panel, ToolGrid, ToolProps, Unavailable, useCurrencySymbol, useToolOutput, useToolState } from '../framework';

type S = { ticketPrice: number | null; quantity: number | null; platformPercent: number | null; platformFixed: number | null; paymentPercent: number | null; paymentFixed: number | null; vatOnFeesPercent: number | null; mode: 'absorb' | 'pass' };
const D: S = { ticketPrice: null, quantity: 100, platformPercent: null, platformFixed: null, paymentPercent: 0, paymentFixed: 0, vatOnFeesPercent: 0, mode: 'absorb' };
const EX: S = { ticketPrice: 20, quantity: 150, platformPercent: 6.95, platformFixed: 0.59, paymentPercent: 0, paymentFixed: 0, vatOnFeesPercent: 0, mode: 'absorb' };

export default function BookingFeeCalculator({ ctx }: ToolProps) {
  const { fmt } = ctx;
  const sym = useCurrencySymbol(fmt);
  const [s, set, ctl] = useToolState<S>(ctx, D, (p) => ({ ticketPrice: p.ticketPrice, quantity: p.expectedAttendance }));
  const ready = s.ticketPrice !== null;
  const calc = (mode: 'absorb' | 'pass') => calculateBookingFees({ ticketPrice: s.ticketPrice ?? 0, quantity: s.quantity ?? 0, platformPercent: s.platformPercent ?? 0, platformFixed: s.platformFixed ?? 0, paymentPercent: s.paymentPercent ?? 0, paymentFixed: s.paymentFixed ?? 0, vatOnFeesPercent: s.vatOnFeesPercent ?? 0, mode });
  const r = useMemo(() => (ready ? { absorb: calc('absorb'), pass: calc('pass') } : null), [s, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = r?.[s.mode];
  const errs = cur?.issues.filter((i) => i.level === 'error') ?? [];
  const rows = (x: NonNullable<typeof cur>): [string, string][] => [['Buyer pays per ticket', fmt.money(x.buyerPays)], ['Fees per ticket', fmt.money(x.feesPerTicket)], ['You receive per ticket', fmt.money(x.organiserReceives)], ['Effective fee rate', fmt.pct(x.effectiveFeePercent)], [`Buyers pay (×${fmt.num(s.quantity)})`, fmt.money(x.totalBuyerPays)], ['Total fees', fmt.money(x.totalFees)], ['You receive in total', fmt.money(x.totalOrganiserReceives)]];
  useToolOutput({
    saveData: () => s, reset: ctl.reset, loadExample: () => ctl.replace(EX),
    report: () => r && !errs.length ? { title: 'Booking Fees', subtitle: ctx.project?.name, summary: [['Ticket price', fmt.money(s.ticketPrice)], ['Tickets', fmt.num(s.quantity)], ['Platform fee', `${fmt.pct(s.platformPercent)} + ${fmt.money(s.platformFixed)}`], ['Payment fee', `${fmt.pct(s.paymentPercent)} + ${fmt.money(s.paymentFixed)}`], ['VAT on fees', fmt.pct(s.vatOnFeesPercent)]], tables: [{ title: 'Absorb vs pass on', head: ['Measure', 'Absorb fees', 'Pass fees on'], rows: rows(r.absorb).map(([k, v], i) => [k, v, rows(r.pass)[i][1]]) }], notes: ['Fee rates are those entered by the user. Check your ticketing provider’s current pricing.'] } : null,
  });
  const m = (k: keyof S, label: string, hint?: string) => <NumberField label={label} hint={hint} prefix={sym} value={s[k] as number | null} onChange={(v) => set({ [k]: v } as Partial<S>)} />;
  const p = (k: keyof S, label: string, hint?: string) => <NumberField label={label} hint={hint} suffix="%" value={s[k] as number | null} onChange={(v) => set({ [k]: v } as Partial<S>)} />;
  return (
    <ToolGrid
      inputs={<>
        <Panel title="Ticket"><div className="grid gap-4 sm:grid-cols-2">{m('ticketPrice', 'Ticket price')}<NumberField label="Tickets sold" integer value={s.quantity} onChange={(v) => set({ quantity: v })} /></div></Panel>
        <Panel title="Fees (from your provider)"><div className="grid gap-4 sm:grid-cols-2">{p('platformPercent', 'Platform fee %')}{m('platformFixed', 'Platform fee per ticket')}{p('paymentPercent', 'Payment processing %', 'If charged separately')}{m('paymentFixed', 'Payment fee per ticket')}{p('vatOnFeesPercent', 'VAT on fees', 'If your provider adds VAT to fees')}</div></Panel>
        <Panel title="Who pays the fees?"><Segmented label="Fee handling" value={s.mode} onChange={(v) => set({ mode: v })} options={[{ value: 'absorb', label: 'I absorb them' }, { value: 'pass', label: 'Pass on to buyers' }]} /></Panel>
      </>}
      results={!r || !cur ? <Unavailable>Enter a ticket price and your provider’s fees.</Unavailable> : errs.length ? <IssueList issues={errs} /> : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Buyer pays" value={fmt.money(cur.buyerPays)} />
            <Stat label="You receive" value={fmt.money(cur.organiserReceives)} tone="brand" />
            <Stat label="Fees per ticket" value={fmt.money(cur.feesPerTicket)} sub={fmt.pct(cur.effectiveFeePercent) + ' of buyer price'} />
          </div>
          <IssueList issues={cur.issues} />
          <Panel title="Absorb vs pass on">
            <div className="overflow-x-auto"><table className="table-etb"><thead><tr><th>Measure</th><th>Absorb fees</th><th>Pass fees on</th></tr></thead>
              <tbody>{rows(r.absorb).map(([k, v], i) => <tr key={k}><td>{k}</td><td className="tabular-nums">{v}</td><td className="tabular-nums">{rows(r.pass)[i][1]}</td></tr>)}</tbody></table></div>
          </Panel>
          <Panel title="Difference"><KV rows={[['Extra income from passing fees on', fmt.money(r.pass.totalOrganiserReceives - r.absorb.totalOrganiserReceives), 'good'], ['Extra each buyer pays', fmt.money(r.pass.buyerPays - r.absorb.buyerPays)]]} /></Panel>
        </>
      )}
    />
  );
}
