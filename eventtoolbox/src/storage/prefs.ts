/** Lightweight preferences in localStorage, every access guarded. */
import { DEFAULT_FORMAT, FormatPrefs } from '@/lib/format';

export interface Prefs extends FormatPrefs {
  country: string;
  measurement: 'metric' | 'imperial';
  defaultTaxPercent: number;
  favourites: string[];
  recent: { id: string; at: number }[];
  lastBackupAt: number | null;
  activeProjectId: string | null;
  demoOffered: boolean;
  sidebarCollapsed: boolean;
  devPremiumPreview: boolean; // only honoured in development builds
}

export const DEFAULT_PREFS: Prefs = {
  ...DEFAULT_FORMAT,
  country: 'United Kingdom',
  measurement: 'metric',
  defaultTaxPercent: 20,
  favourites: [],
  recent: [],
  lastBackupAt: null,
  activeProjectId: null,
  demoOffered: false,
  sidebarCollapsed: false,
  devPremiumPreview: false,
};

const KEY = 'etb:prefs:v1';
type Listener = (p: Prefs) => void;
const listeners = new Set<Listener>();
let cache: Prefs | null = null;

export function loadPrefs(): Prefs {
  if (cache) return cache;
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
    cache = raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : { ...DEFAULT_PREFS };
  } catch {
    cache = { ...DEFAULT_PREFS };
  }
  return cache!;
}

export function savePrefs(patch: Partial<Prefs>): Prefs {
  const next = { ...loadPrefs(), ...patch };
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable or full — keep in memory for this session */
  }
  listeners.forEach((l) => l(next));
  return next;
}

export function subscribePrefs(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function toggleFavourite(id: string): boolean {
  const p = loadPrefs();
  const has = p.favourites.includes(id);
  savePrefs({ favourites: has ? p.favourites.filter((f) => f !== id) : [...p.favourites, id] });
  return !has;
}

export function recordRecent(id: string) {
  const p = loadPrefs();
  savePrefs({ recent: [{ id, at: Date.now() }, ...p.recent.filter((r) => r.id !== id)].slice(0, 12) });
}
