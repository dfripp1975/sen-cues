/**
 * Premium state comes ONLY from the server (/api/licence/status, which
 * validates an HttpOnly signed session cookie against D1). Nothing in the
 * browser — URL, localStorage, JS variables — can grant premium access.
 * In development builds a clearly labelled local preview toggle exists;
 * it is compiled out of production builds (import.meta.env.DEV is false).
 */
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import type { PaidPlanId } from '@shared/pricing';
import { usePrefs } from '@/hooks/usePrefs';

export interface Entitlement {
  premium: boolean;
  plan: PaidPlanId | null;
  status: 'active' | 'expired' | 'revoked' | 'refunded' | 'none';
  expiresAt: number | null;
  keyHint: string | null;
  dev?: boolean;
}

export interface ServerConfig {
  paymentsConfigured: boolean;
  environment: string;
  foundingAvailable: boolean;
  devUnlockAvailable: boolean;
}

interface PremiumState {
  loading: boolean;
  entitlement: Entitlement;
  config: ServerConfig | null;
  backendReachable: boolean;
  isPremium: boolean;
  devPreview: boolean;
  refresh: () => Promise<void>;
  setEntitlement: (e: Entitlement) => void;
}

const NONE: Entitlement = { premium: false, plan: null, status: 'none', expiresAt: null, keyHint: null };
const Ctx = createContext<PremiumState>({
  loading: true, entitlement: NONE, config: null, backendReachable: false, isPremium: false, devPreview: false,
  refresh: async () => {}, setEntitlement: () => {},
});

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url, { credentials: 'same-origin', headers: { Accept: 'application/json' } });
    if (!(r.headers.get('Content-Type') || '').includes('application/json')) return null;
    return (await r.json()) as T;
  } catch {
    return null;
  }
}

export function PremiumProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [entitlement, setEntitlement] = useState<Entitlement>(NONE);
  const [config, setConfig] = useState<ServerConfig | null>(null);
  const [reachable, setReachable] = useState(false);
  const prefs = usePrefs();

  const refresh = useCallback(async () => {
    const [s, c] = await Promise.all([getJson<{ entitlement: Entitlement }>('/api/licence/status'), getJson<ServerConfig>('/api/config')]);
    setReachable(!!c);
    setConfig(c);
    setEntitlement(s?.entitlement ?? NONE);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const devPreview = import.meta.env.DEV && prefs.devPremiumPreview;
  return (
    <Ctx.Provider value={{ loading, entitlement, config, backendReachable: reachable, isPremium: entitlement.premium || devPreview, devPreview, refresh, setEntitlement }}>
      {children}
    </Ctx.Provider>
  );
}

export const usePremium = () => useContext(Ctx);

export async function postJson<T>(url: string, body: unknown): Promise<{ ok: boolean; status: number; data: T | null }> {
  try {
    const r = await fetch(url, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) });
    const isJson = (r.headers.get('Content-Type') || '').includes('application/json');
    return { ok: r.ok, status: r.status, data: isJson ? ((await r.json()) as T) : null };
  } catch {
    return { ok: false, status: 0, data: null };
  }
}
