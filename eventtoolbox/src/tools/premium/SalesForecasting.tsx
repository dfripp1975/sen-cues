import { useMemo, useRef } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import { forecastSales, SalesRecord } from '@/engines/forecast';
import { IssueList, NumberField, Stat, TextField, useToast } from '@/components/ui';
import { Chart, PALETTE } from '@/components/Chart';
import { parseCsv } from '@/lib/csv';
import { uid, toISODate, parseISODate } from '@/lib/format';
import { Panel, ToolProps, useToolOutput, useToolState } from '../framework';

type S = { records: SalesRecord[]; eventDate: string; capacity: number | null; paceWindowDays: number | null; surgeMultiplier: number | null; surgeDays: number | null };
const D: S = { records: [], eventDate: '', capacity: null, paceWindowDays: 14, surgeMultiplier: 1.5, surgeDays: 7 };

export default function SalesForecasting({ ctx }: ToolProps) {
  const { fmt, today } = ctx;
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [s, set, ctl] = useToolState<S>(ctx, D, (p) => ({ records: p.salesRecords, eventDate: p.startDate, capacity: p.capacity }));
  const r = useMemo(() => forecastSales({ records: s.records, eventDate: s.eventDate, capacity: s.capacity ?? 0, today, paceWindowDays: s.paceWindowDays ?? 14, surgeMultiplier: s.surgeMultiplier ?? 1, surgeDays: s.surgeDays ?? 0 }), [s, today]);
  const upd = (id: string, patch: Partial<SalesRecord>) => set({ records: s.records.map((x) => (x.id === id ? { ...x, ...patch } : x)) });
  const sorted = [...s.records].sort((a, b) => b.date.localeCompare(a.date));

  const importCsv = async (f: File) => {
    if (f.size > 2_000_000) return toast('That file is too large (2 MB maximum).', 'error');
    const rows = parseCsv(await f.text());
    const out: SalesRecord[] = [];
    for (const row of rows) {
      const [dateRaw, qtyRaw] = row;
      let date = (dateRaw ?? '').trim();
      const m = date.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      if (m) date = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
      const qty = Number((qtyRaw ?? '').replace(/[^\d.-]/g, ''));
      if (parseISODate(date) && Number.isFinite(qty)) out.push({ id: uid('s'), date, sold: qty });
    }
    if (!out.length) return toast('No rows found. Use two columns: date (YYYY-MM-DD or DD/MM/YYYY) and tickets sold that day.', 'error');
    set({ records: [...s.records, ...out] });
    toast(`Imported ${out.length} row(s)`);
  };

  useToolOutput({
    saveData: () => ({ paceWindowDays: s.paceWindowDays, surgeMultiplier: s.surgeMultiplier, surgeDays: s.surgeDays }),
    reset: () => ctl.replace({ ...D, eventDate: ctx.project?.startDate ?? '', capacity: ctx.project?.capacity ?? null }),
    loadExample: () => {
      const ev = new Date(today); ev.setDate(ev.getDate() + 30);
      const recs: SalesRecord[] = Array.from({ length: 28 }, (_, i) => { const d = new Date(today); d.setDate(d.getDate() - 27 + i); return { id: uid('s'), date: toISODate(d), sold: i === 0 ? 40 : Math.round(4 + (i % 5) + i / 4) }; });
      ctl.replace({ ...D, records: recs, eventDate: toISODate(ev), capacity: 500 });
    },
    applyLabel: 'Update the event’s ticket sales records, event date and capacity',
    applyToProject: () => ({ salesRecords: s.records, ...(s.eventDate ? { startDate: s.eventDate } : {}), ...(s.capacity ? { capacity: s.capacity } : {}) }),
    report: () => ({
      title: 'Ticket Sales Forecast', subtitle: ctx.project?.name,
      summary: [['Sold to date', fmt.num(r.soldToDate)], ['Days remaining', fmt.num(r.daysRemaining)], ['Recent daily pace', fmt.num(r.recentDailyPace, 1)], ['Forecast (low / expected / high)', `${fmt.num(r.forecastLow)} / ${fmt.num(r.forecastExpected)} / ${fmt.num(r.forecastHigh)}`], ['Expected % of capacity', fmt.pct(r.percentOfCapacity)], ['Estimated sell-out date', r.sellOutDate ? fmt.date(r.sellOutDate) : 'Not at current pace'], ['Daily sales needed to sell out', fmt.num(r.requiredDailyToSellOut, 1)]],
      tables: [{ title: 'Daily sales', head: ['Date', 'Sold'], rows: [...s.records].sort((a, b) => a.date.localeCompare(b.date)).map((x) => [x.date, x.sold]) }, { title: 'Forecast series', head: ['Date', 'Actual cumulative', 'Low', 'Expected', 'High'], rows: r.series.map((p) => [p.date, p.actual ?? '', p.low ?? '', p.expected ?? '', p.high ?? '']) }],
      notes: ['Forecasts are estimates based on your sales pace and assumptions.'],
    }),
  });

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Sold to date" value={fmt.num(r.soldToDate)} sub={s.capacity ? `${fmt.pct((r.soldToDate / s.capacity) * 100)} of capacity` : undefined} />
        <Stat big label="Expected final sales" value={fmt.num(r.forecastExpected)} tone="brand" sub={`Range ${fmt.num(r.forecastLow)}–${fmt.num(r.forecastHigh)}`} />
        <Stat label="Sell-out date" value={r.sellOutDate ? fmt.date(r.sellOutDate) : 'Not at current pace'} tone={r.sellOutDate ? 'good' : 'default'} />
        <Stat label="Needed per day to sell out" value={fmt.num(r.requiredDailyToSellOut, 1)} sub={`Current pace ${fmt.num(r.recentDailyPace, 1)}/day`} />
      </div>
      <IssueList issues={r.issues} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="space-y-6">
          <Panel title="Event and assumptions"><div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Event date" type="date" value={s.eventDate} onChange={(v) => set({ eventDate: v })} />
            <NumberField label="Capacity" integer value={s.capacity} onChange={(v) => set({ capacity: v })} />
            <NumberField label="Pace window" suffix="days" integer value={s.paceWindowDays} onChange={(v) => set({ paceWindowDays: v })} hint="Recent days used for current pace" />
            <NumberField label="Late-sales surge" suffix="×" value={s.surgeMultiplier} onChange={(v) => set({ surgeMultiplier: v })} hint="1 = no surge" />
            <NumberField label="Surge period" suffix="days" integer value={s.surgeDays} onChange={(v) => set({ surgeDays: v })} hint="Final days before the event" />
          </div></Panel>
          <Panel title="Daily sales">
            <div className="flex flex-wrap gap-2">
              <button className="btn-dark btn-sm" onClick={() => set({ records: [{ id: uid('s'), date: toISODate(today), sold: 0 }, ...s.records] })}><Plus size={15} /> Add day</button>
              <button className="btn-outline btn-sm" onClick={() => fileRef.current?.click()}><Upload size={15} /> Import CSV</button>
              <input ref={fileRef} type="file" accept=".csv,text/csv" className="sr-only" aria-label="Import sales CSV" onChange={(e) => { const f = e.target.files?.[0]; if (f) importCsv(f); e.target.value = ''; }} />
            </div>
            <p className="mt-2 text-xs text-slate">One row per day with the number sold that day (not running totals). CSV: date, tickets sold.</p>
            <ul className="mt-3 max-h-96 space-y-2 overflow-y-auto pr-1">
              {sorted.map((x) => (
                <li key={x.id} className="flex items-end gap-2">
                  <div className="flex-1"><label className="sr-only" htmlFor={`d-${x.id}`}>Date</label><input id={`d-${x.id}`} type="date" className="input" value={x.date} onChange={(e) => upd(x.id, { date: e.target.value })} /></div>
                  <div className="w-28"><label className="sr-only" htmlFor={`q-${x.id}`}>Tickets sold</label><input id={`q-${x.id}`} inputMode="numeric" className="input text-right" value={x.sold} onChange={(e) => { const n = Number(e.target.value); if (Number.isFinite(n)) upd(x.id, { sold: n }); }} /></div>
                  <button className="btn-ghost btn-sm" aria-label={`Delete ${x.date}`} onClick={() => set({ records: s.records.filter((y) => y.id !== x.id) })}><Trash2 size={15} /></button>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
        <Panel title="Cumulative sales and forecast">
          {r.series.length > 1 ? (
            <Chart height={340} label="Line chart of cumulative ticket sales and forecast range" config={{ type: 'line', data: { labels: r.series.map((p) => fmt.date(p.date)), datasets: [
              { label: 'Actual', data: r.series.map((p) => p.actual), borderColor: PALETTE[1], backgroundColor: PALETTE[1], pointRadius: 0, spanGaps: false },
              { label: 'Expected', data: r.series.map((p) => p.expected), borderColor: PALETTE[0], backgroundColor: PALETTE[0], borderDash: [6, 4], pointRadius: 0 },
              { label: 'Low', data: r.series.map((p) => p.low), borderColor: PALETTE[4], pointRadius: 0, borderWidth: 1 },
              { label: 'High', data: r.series.map((p) => p.high), borderColor: PALETTE[3], pointRadius: 0, borderWidth: 1 },
              ...(s.capacity ? [{ label: 'Capacity', data: r.series.map(() => s.capacity), borderColor: PALETTE[6], pointRadius: 0, borderWidth: 1 }] : []),
            ] } }} />
          ) : <p className="text-sm text-slate">Add daily sales and an event date to see the chart.</p>}
        </Panel>
      </div>
    </div>
  );
}
