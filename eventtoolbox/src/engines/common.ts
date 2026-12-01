import { isNum } from '@/lib/format';

/** A result that may be impossible to compute. Never returns NaN/Infinity. */
export type Maybe<T> = { ok: true; value: T } | { ok: false; reason: string };

export interface Issue {
  field?: string;
  level: 'error' | 'warning' | 'info';
  message: string;
}

export function n(v: number | null | undefined, fallback = 0): number {
  return isNum(v) ? v : fallback;
}

export function sum(values: Array<number | null | undefined>): number {
  return values.reduce<number>((a, b) => a + n(b), 0);
}

export function safeDiv(a: number, b: number): number | null {
  if (!isNum(a) || !isNum(b) || b === 0) return null;
  const r = a / b;
  return isNum(r) ? r : null;
}

export function pct(part: number, whole: number): number | null {
  const r = safeDiv(part, whole);
  return r === null ? null : r * 100;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export function requireNonNegative(issues: Issue[], field: string, label: string, v: number | null | undefined) {
  if (isNum(v) && v < 0) issues.push({ field, level: 'error', message: `${label} cannot be negative.` });
}

export function hasErrors(issues: Issue[]): boolean {
  return issues.some((i) => i.level === 'error');
}
