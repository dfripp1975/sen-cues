/** Ticket Sales Forecasting engine. */
import { parseISODate, toISODate } from '@/lib/format';
import { addDays, daysBetween } from './dates';
import { Issue, n } from './common';

export interface SalesRecord {
  id: string;
  date: string; // yyyy-mm-dd
  sold: number; // tickets sold that day
}

export interface ForecastInput {
  records: SalesRecord[];
  eventDate: string;
  capacity: number;
  today: Date;
  /** Days of recent history used for the pace (default 14). */
  paceWindowDays: number;
  /**
   * Final-weeks uplift: many events sell a large share late. Multiplier
   * applied to daily pace during the last `surgeDays` before the event.
   */
  surgeMultiplier: number;
  surgeDays: number;
}

export interface ForecastPoint {
  date: string;
  actual: number | null; // cumulative
  low: number | null;
  expected: number | null;
  high: number | null;
}

export interface ForecastResult {
  issues: Issue[];
  soldToDate: number;
  daysRemaining: number;
  recentDailyPace: number;
  overallDailyPace: number;
  forecastLow: number;
  forecastExpected: number;
  forecastHigh: number;
  sellOutDate: string | null;
  percentOfCapacity: number | null;
  requiredDailyToSellOut: number | null;
  series: ForecastPoint[];
}

/** Expected sales over `days` future days at `pace`, with a late surge. */
export function projectSales(pace: number, days: number, surgeMultiplier: number, surgeDays: number): number {
  if (days <= 0) return 0;
  const surge = Math.min(days, Math.max(0, surgeDays));
  return pace * (days - surge) + pace * Math.max(0, surgeMultiplier) * surge;
}

export function forecastSales(i: ForecastInput): ForecastResult {
  const issues: Issue[] = [];
  const ev = parseISODate(i.eventDate);
  const today = new Date(i.today.getFullYear(), i.today.getMonth(), i.today.getDate());
  const valid = i.records.filter((r) => parseISODate(r.date) && Number.isFinite(r.sold));
  if (valid.length !== i.records.length) issues.push({ level: 'warning', message: 'Rows with an invalid date or quantity were ignored.' });
  if (valid.some((r) => r.sold < 0)) issues.push({ level: 'warning', message: 'Negative daily sales (e.g. refunds) reduce the cumulative total.' });
  const future = valid.filter((r) => daysBetween(today, parseISODate(r.date)!) > 0);
  if (future.length) issues.push({ level: 'warning', message: 'Some sales records are dated in the future and were ignored.' });
  const past = valid.filter((r) => daysBetween(today, parseISODate(r.date)!) <= 0).sort((a, b) => a.date.localeCompare(b.date));

  // Merge duplicate dates.
  const byDate = new Map<string, number>();
  for (const r of past) byDate.set(r.date, (byDate.get(r.date) ?? 0) + n(r.sold));
  const dates = [...byDate.keys()].sort();
  const soldToDate = [...byDate.values()].reduce((a, b) => a + b, 0);
  const cap = n(i.capacity);

  if (!ev) issues.push({ field: 'eventDate', level: 'error', message: 'Enter a valid event date.' });
  const daysRemaining = ev ? Math.max(0, daysBetween(today, ev)) : 0;
  if (ev && daysBetween(today, ev) < 0) issues.push({ level: 'info', message: 'The event date has passed; the forecast shows final sales.' });

  const window = Math.max(1, Math.floor(n(i.paceWindowDays, 14)));
  const windowStart = addDays(today, -window + 1);
  let windowSold = 0;
  for (const d of dates) if (daysBetween(windowStart, parseISODate(d)!) >= 0) windowSold += byDate.get(d)!;
  const first = dates.length ? parseISODate(dates[0])! : today;
  const activeDays = Math.max(1, daysBetween(first, today) + 1);
  const recentDailyPace = Math.max(0, windowSold / Math.min(window, activeDays));
  const overallDailyPace = Math.max(0, soldToDate / activeDays);

  const sm = n(i.surgeMultiplier, 1);
  const sd = n(i.surgeDays, 0);
  const expAdd = projectSales(recentDailyPace, daysRemaining, sm, sd);
  const lowAdd = projectSales(Math.min(recentDailyPace, overallDailyPace) * 0.75, daysRemaining, Math.max(1, sm * 0.75), sd);
  const highAdd = projectSales(Math.max(recentDailyPace, overallDailyPace) * 1.25, daysRemaining, sm * 1.25, sd);
  const capIt = (v: number) => (cap > 0 ? Math.min(cap, v) : v);
  const forecastExpected = Math.round(capIt(soldToDate + expAdd));
  const forecastLow = Math.round(capIt(soldToDate + lowAdd));
  const forecastHigh = Math.round(capIt(soldToDate + highAdd));
  if (cap > 0 && soldToDate > cap) issues.push({ level: 'warning', message: 'Tickets sold already exceed the capacity you entered.' });

  // Sell-out date at expected pace.
  let sellOutDate: string | null = null;
  if (cap > 0 && ev) {
    let cum = soldToDate;
    if (cum >= cap) sellOutDate = toISODate(today);
    else
      for (let d = 1; d <= daysRemaining; d++) {
        const inSurge = daysRemaining - d < sd;
        cum += recentDailyPace * (inSurge ? sm : 1);
        if (cum >= cap) {
          sellOutDate = toISODate(addDays(today, d));
          break;
        }
      }
  }

  // Series for the chart: actual cumulative to today, then projection.
  const series: ForecastPoint[] = [];
  let cum = 0;
  if (dates.length) {
    const span = daysBetween(first, today);
    for (let d = 0; d <= span; d++) {
      const iso = toISODate(addDays(first, d));
      cum += byDate.get(iso) ?? 0;
      series.push({ date: iso, actual: cum, low: null, expected: null, high: null });
    }
  }
  if (ev && daysRemaining > 0) {
    if (series.length) {
      const last = series[series.length - 1];
      last.low = last.expected = last.high = last.actual;
    }
    const step = Math.max(1, Math.ceil(daysRemaining / 60));
    for (let d = step; d <= daysRemaining; d += step) {
      series.push({
        date: toISODate(addDays(today, d)),
        actual: null,
        low: Math.round(capIt(soldToDate + projectSales(Math.min(recentDailyPace, overallDailyPace) * 0.75, d, Math.max(1, sm * 0.75), Math.max(0, sd - (daysRemaining - d))))),
        expected: Math.round(capIt(soldToDate + projectSales(recentDailyPace, d, sm, Math.max(0, sd - (daysRemaining - d))))),
        high: Math.round(capIt(soldToDate + projectSales(Math.max(recentDailyPace, overallDailyPace) * 1.25, d, sm * 1.25, Math.max(0, sd - (daysRemaining - d))))),
      });
    }
  }

  return {
    issues,
    soldToDate,
    daysRemaining,
    recentDailyPace,
    overallDailyPace,
    forecastLow,
    forecastExpected,
    forecastHigh,
    sellOutDate,
    percentOfCapacity: cap > 0 ? (forecastExpected / cap) * 100 : null,
    requiredDailyToSellOut: cap > 0 && daysRemaining > 0 ? Math.max(0, (cap - soldToDate) / daysRemaining) : null,
    series,
  };
}
