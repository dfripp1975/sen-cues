import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_PREFS, Prefs, loadPrefs, subscribePrefs } from '@/storage/prefs';
import { fmtDate, fmtMoney, fmtNumber, fmtPercent, fmtTime } from '@/lib/format';

/** Preferences, with SSR-safe defaults on the first render. */
export function usePrefs(): Prefs {
  const [p, setP] = useState<Prefs>(DEFAULT_PREFS);
  useEffect(() => {
    setP(loadPrefs());
    return subscribePrefs(setP);
  }, []);
  return p;
}

export interface Formatters {
  currency: string;
  money: (v: number | null | undefined) => string;
  num: (v: number | null | undefined, dp?: number) => string;
  pct: (v: number | null | undefined, dp?: number) => string;
  date: (v: string | Date | null | undefined) => string;
  time: (v: string | null | undefined) => string;
}

export function useFormat(currencyOverride?: string | null): Formatters {
  const p = usePrefs();
  return useMemo(() => {
    const currency = currencyOverride || p.currency;
    return {
      currency,
      money: (v) => fmtMoney(v, { currency, locale: p.locale }),
      num: (v, dp = 0) => fmtNumber(v, p.locale, dp),
      pct: (v, dp = 1) => fmtPercent(v, p.locale, dp),
      date: (v) => fmtDate(v, p),
      time: (v) => fmtTime(v, p.timeFormat),
    };
  }, [p, currencyOverride]);
}
