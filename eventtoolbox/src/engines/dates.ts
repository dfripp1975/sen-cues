/** Countdown, working-day and date helpers. Dates are ISO yyyy-mm-dd, local time. */
import { parseISODate, toISODate } from '@/lib/format';

const DAY = 86_400_000;

/** Whole calendar days from a to b (b - a), ignoring DST shifts. */
export function daysBetween(a: Date, b: Date): number {
  const ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((ub - ua) / DAY);
}

export function addDays(d: Date, days: number): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  r.setDate(r.getDate() + days);
  return r;
}

/** Working days (Mon–Fri, excluding listed holidays) after `from` up to and including `to`. */
export function workingDaysBetween(from: Date, to: Date, holidays: string[] = []): number {
  const total = daysBetween(from, to);
  if (total <= 0) return 0;
  const hol = new Set(holidays);
  let count = 0;
  for (let i = 1; i <= total; i++) {
    const d = addDays(from, i);
    const dow = d.getDay();
    if (dow !== 0 && dow !== 6 && !hol.has(toISODate(d))) count++;
  }
  return count;
}

export interface CountdownInput {
  eventDate: string;
  eventTime?: string;
  today: Date;
  holidays?: string[];
}

export interface CountdownResult {
  valid: boolean;
  error?: string;
  days: number;
  weeks: number;
  remainderDays: number;
  workingDays: number;
  weekends: number;
  hours: number | null;
  isPast: boolean;
  isToday: boolean;
  milestones: { label: string; date: string; daysFromToday: number; passed: boolean }[];
}

export const STANDARD_MILESTONES: { label: string; daysBefore: number }[] = [
  { label: 'Confirm venue, budget and date', daysBefore: 180 },
  { label: 'Launch ticket sales / registration', daysBefore: 120 },
  { label: 'Book key suppliers and speakers', daysBefore: 90 },
  { label: 'Early bird pricing ends (typical)', daysBefore: 60 },
  { label: 'Final marketing push begins', daysBefore: 28 },
  { label: 'Confirm final numbers with caterer', daysBefore: 14 },
  { label: 'Staff and volunteer briefing', daysBefore: 7 },
  { label: 'Final checks and run-sheet sign-off', daysBefore: 2 },
];

export function countdown(i: CountdownInput): CountdownResult {
  const ev = parseISODate(i.eventDate);
  const empty: CountdownResult = {
    valid: false,
    days: 0,
    weeks: 0,
    remainderDays: 0,
    workingDays: 0,
    weekends: 0,
    hours: null,
    isPast: false,
    isToday: false,
    milestones: [],
  };
  if (!ev) return { ...empty, error: 'Enter a valid event date.' };
  const today = new Date(i.today.getFullYear(), i.today.getMonth(), i.today.getDate());
  const days = daysBetween(today, ev);
  let hours: number | null = null;
  if (i.eventTime && /^\d{2}:\d{2}$/.test(i.eventTime)) {
    const [h, m] = i.eventTime.split(':').map(Number);
    const at = new Date(ev.getFullYear(), ev.getMonth(), ev.getDate(), h, m);
    hours = Math.floor((at.getTime() - i.today.getTime()) / 3_600_000);
  }
  const abs = Math.max(0, days);
  const workingDays = workingDaysBetween(today, ev, i.holidays);
  let weekends = 0;
  for (let k = 1; k <= abs; k++) if (addDays(today, k).getDay() === 6) weekends++;
  return {
    valid: true,
    days,
    weeks: Math.floor(abs / 7),
    remainderDays: abs % 7,
    workingDays,
    weekends,
    hours,
    isPast: days < 0,
    isToday: days === 0,
    milestones: STANDARD_MILESTONES.map((m) => {
      const d = addDays(ev, -m.daysBefore);
      const dft = daysBetween(today, d);
      return { label: m.label, date: toISODate(d), daysFromToday: dft, passed: dft < 0 };
    }),
  };
}
