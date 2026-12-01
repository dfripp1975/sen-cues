/** Event Cash Flow Planner engine. */
import { parseISODate, toISODate } from '@/lib/format';
import { addDays, daysBetween } from './dates';
import { Issue, n } from './common';

export interface CashItem {
  id: string;
  date: string;
  description: string;
  type: 'in' | 'out';
  amount: number;
  status: 'expected' | 'confirmed' | 'received' | 'paid';
}

export interface CashPeriod {
  label: string;
  start: string;
  end: string;
  inflow: number;
  outflow: number;
  net: number;
  closing: number;
}

export interface CashFlowResult {
  issues: Issue[];
  periods: CashPeriod[];
  totalIn: number;
  totalOut: number;
  closingBalance: number;
  lowestBalance: number;
  lowestDate: string | null;
  firstNegativeDate: string | null;
  undated: number;
}

function startOfWeek(d: Date): Date {
  const dow = (d.getDay() + 6) % 7; // Monday = 0
  return addDays(d, -dow);
}

export function cashFlow(items: CashItem[], openingBalance: number, granularity: 'week' | 'month'): CashFlowResult {
  const issues: Issue[] = [];
  const dated = items.filter((i) => parseISODate(i.date));
  const undated = items.length - dated.length;
  if (undated) issues.push({ level: 'warning', message: `${undated} item(s) without a valid date are excluded from the timeline.` });
  if (items.some((i) => n(i.amount) < 0)) issues.push({ level: 'warning', message: 'Enter amounts as positive numbers and choose money in or money out.' });
  const sorted = [...dated].sort((a, b) => a.date.localeCompare(b.date));

  // Running balance day by day for lowest point detection.
  let bal = n(openingBalance);
  let lowest = bal;
  let lowestDate: string | null = null;
  let firstNegative: string | null = bal < 0 ? 'opening' : null;
  const byDay = new Map<string, number>();
  for (const i of sorted) byDay.set(i.date, (byDay.get(i.date) ?? 0) + (i.type === 'in' ? 1 : -1) * Math.abs(n(i.amount)));
  for (const [date, delta] of [...byDay.entries()].sort()) {
    bal += delta;
    if (bal < lowest) {
      lowest = bal;
      lowestDate = date;
    }
    if (bal < 0 && !firstNegative) firstNegative = date;
  }

  const periods: CashPeriod[] = [];
  if (sorted.length) {
    const first = parseISODate(sorted[0].date)!;
    const last = parseISODate(sorted[sorted.length - 1].date)!;
    let cursor = granularity === 'week' ? startOfWeek(first) : new Date(first.getFullYear(), first.getMonth(), 1);
    let running = n(openingBalance);
    let guard = 0;
    while (daysBetween(cursor, last) >= 0 && guard++ < 520) {
      const next = granularity === 'week' ? addDays(cursor, 7) : new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
      const end = addDays(next, -1);
      let inflow = 0;
      let outflow = 0;
      for (const i of sorted) {
        const d = parseISODate(i.date)!;
        if (daysBetween(cursor, d) >= 0 && daysBetween(d, end) >= 0) {
          if (i.type === 'in') inflow += Math.abs(n(i.amount));
          else outflow += Math.abs(n(i.amount));
        }
      }
      running += inflow - outflow;
      periods.push({
        label:
          granularity === 'week'
            ? `w/c ${toISODate(cursor)}`
            : cursor.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }),
        start: toISODate(cursor),
        end: toISODate(end),
        inflow,
        outflow,
        net: inflow - outflow,
        closing: running,
      });
      cursor = next;
    }
  }
  const totalIn = sorted.filter((i) => i.type === 'in').reduce((a, i) => a + Math.abs(n(i.amount)), 0);
  const totalOut = sorted.filter((i) => i.type === 'out').reduce((a, i) => a + Math.abs(n(i.amount)), 0);
  if (firstNegative) issues.push({ level: 'warning', message: 'Your cash balance goes below zero. Consider moving supplier payment dates, asking for staged deposits, or arranging funds in advance.' });
  return {
    issues,
    periods,
    totalIn,
    totalOut,
    closingBalance: n(openingBalance) + totalIn - totalOut,
    lowestBalance: lowest,
    lowestDate,
    firstNegativeDate: firstNegative,
    undated,
  };
}
