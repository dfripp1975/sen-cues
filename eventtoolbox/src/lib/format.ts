import { currencyDecimals } from '@/config/currencies';

export interface FormatPrefs {
  currency: string;
  locale: string; // number/date formatting locale, e.g. en-GB
  dateFormat: 'locale' | 'dd/mm/yyyy' | 'mm/dd/yyyy' | 'yyyy-mm-dd';
  timeFormat: '24h' | '12h';
}

export const DEFAULT_FORMAT: FormatPrefs = {
  currency: 'GBP',
  locale: 'en-GB',
  dateFormat: 'locale',
  timeFormat: '24h',
};

/** True for finite numbers only — guards against NaN/Infinity reaching the UI. */
export function isNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

/** Round half away from zero to `dp` decimal places, avoiding binary float drift. */
export function round(value: number, dp = 2): number {
  if (!isNum(value)) return value;
  const f = Math.pow(10, dp);
  const n = Math.abs(value) * f;
  const r = Math.round(n + Number.EPSILON * n) / f;
  return value < 0 ? -r : r;
}

export function roundMoney(value: number, currency = 'GBP'): number {
  return round(value, currencyDecimals(currency));
}

const DASH = '—';

export function fmtMoney(value: number | null | undefined, prefs: Pick<FormatPrefs, 'currency' | 'locale'> = DEFAULT_FORMAT): string {
  if (!isNum(value)) return DASH;
  const dp = currencyDecimals(prefs.currency);
  try {
    return new Intl.NumberFormat(prefs.locale, {
      style: 'currency',
      currency: prefs.currency,
      minimumFractionDigits: dp,
      maximumFractionDigits: dp,
    }).format(roundMoney(value, prefs.currency));
  } catch {
    return `${prefs.currency} ${roundMoney(value, prefs.currency).toFixed(dp)}`;
  }
}

export function fmtNumber(value: number | null | undefined, locale = 'en-GB', dp = 0): string {
  if (!isNum(value)) return DASH;
  return new Intl.NumberFormat(locale, { minimumFractionDigits: dp, maximumFractionDigits: dp }).format(round(value, dp));
}

export function fmtPercent(value: number | null | undefined, locale = 'en-GB', dp = 1): string {
  if (!isNum(value)) return DASH;
  return new Intl.NumberFormat(locale, { minimumFractionDigits: 0, maximumFractionDigits: dp }).format(round(value, dp)) + '%';
}

/** Parse an ISO yyyy-mm-dd date as a local date (no timezone shift). */
export function parseISODate(s: string | undefined | null): Date | null {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  return dt;
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function fmtDate(value: string | Date | null | undefined, prefs: Pick<FormatPrefs, 'locale' | 'dateFormat'> = DEFAULT_FORMAT): string {
  const d = typeof value === 'string' ? parseISODate(value) : value;
  if (!d || isNaN(d.getTime())) return DASH;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = String(d.getFullYear());
  switch (prefs.dateFormat) {
    case 'dd/mm/yyyy':
      return `${dd}/${mm}/${yyyy}`;
    case 'mm/dd/yyyy':
      return `${mm}/${dd}/${yyyy}`;
    case 'yyyy-mm-dd':
      return `${yyyy}-${mm}-${dd}`;
    default:
      return new Intl.DateTimeFormat(prefs.locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
  }
}

/** Format "HH:MM" (24h) for display in the chosen time format. */
export function fmtTime(hhmm: string | null | undefined, timeFormat: '24h' | '12h' = '24h'): string {
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm)) return DASH;
  const [h, m] = hhmm.split(':').map(Number);
  if (timeFormat === '24h') return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const suffix = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')}${suffix}`;
}

/** Convert a free-form input string to a number, or null when blank/invalid. */
export function parseNum(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  const s = raw.replace(/[,\s£$€]/g, '').trim();
  if (s === '' || s === '-' || s === '.') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function uid(prefix = ''): string {
  const bytes = new Uint8Array(9);
  (globalThis.crypto ?? ({} as Crypto)).getRandomValues?.(bytes);
  let s = '';
  for (const b of bytes) s += b.toString(36).padStart(2, '0');
  if (!s.replace(/0/g, '')) s = Math.random().toString(36).slice(2) + Date.now().toString(36);
  return prefix + s.slice(0, 14);
}
