/**
 * Shared tool framework. Every tool component:
 *  - receives a ToolCtx (tool definition, selected event project, formatters)
 *  - keeps its inputs with useToolState (restored from the project when saved)
 *  - registers its outputs with useToolOutput so the shell can export,
 *    print, save to the event project, load the example and reset.
 */
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ToolDef } from '@/registry/tools';
import type { EventProject } from '@/storage/types';
import type { Formatters } from '@/hooks/usePrefs';
import type { ReportSpec } from '@/lib/export/report';

export interface ToolCtx {
  tool: ToolDef;
  project: EventProject | null;
  fmt: Formatters;
  today: Date;
}

export interface ToolOutput {
  report: () => ReportSpec | null;
  saveData: () => unknown;
  /** Extra project fields to write on save (shared event data). */
  applyToProject?: (p: EventProject) => Partial<EventProject>;
  /** Human description of what applyToProject changes. */
  applyLabel?: string;
  reset: () => void;
  loadExample: () => void;
}

export interface ToolProps {
  ctx: ToolCtx;
}

type BridgeRef = { current: ToolOutput | null };
export const ToolBridge = createContext<BridgeRef>({ current: null });

/** Register this tool's outputs with the shell (latest values via ref). */
export function useToolOutput(o: ToolOutput) {
  const ref = useContext(ToolBridge);
  ref.current = o;
}

/**
 * Tool state: initial value = saved tool data for the project, else defaults
 * overlaid with values derived from the project (ticket price, capacity...).
 */
export function useToolState<T extends object>(ctx: ToolCtx, defaults: T, fromProject?: (p: EventProject) => Partial<T>): [T, (patch: Partial<T> | ((s: T) => T)) => void, { reset: () => void; replace: (s: T) => void }] {
  const init = (): T => {
    const p = ctx.project;
    const saved = p?.toolData?.[ctx.tool.id] as Partial<T> | undefined;
    const derived = p && fromProject ? stripNulls(fromProject(p)) : {};
    // Saved tool inputs win over values derived from the project's shared data.
    return { ...defaults, ...derived, ...(saved && typeof saved === 'object' ? saved : {}) };
  };
  const [state, setState] = useState<T>(init);
  const projectKey = ctx.project?.id ?? '';
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setState(init());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectKey]);
  const set = (patch: Partial<T> | ((s: T) => T)) => setState((s) => (typeof patch === 'function' ? patch(s) : { ...s, ...patch }));
  const reset = () => setState(ctx.project && fromProject ? { ...defaults, ...stripNulls(fromProject(ctx.project)) } : defaults);
  return [state, set, { reset, replace: setState }];
}

function stripNulls<T extends object>(o: Partial<T>): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== '')) as Partial<T>;
}

export function useCurrencySymbol(fmt: Formatters): string {
  return useMemo(() => {
    try {
      return new Intl.NumberFormat('en-GB', { style: 'currency', currency: fmt.currency, currencyDisplay: 'narrowSymbol' }).formatToParts(0).find((p) => p.type === 'currency')?.value ?? fmt.currency;
    } catch {
      return fmt.currency;
    }
  }, [fmt.currency]);
}

/** Layout helpers used by tools. */
export function ToolGrid({ inputs, results }: { inputs: React.ReactNode; results: React.ReactNode }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="space-y-6">{inputs}</div>
      <div className="space-y-6" aria-live="polite">{results}</div>
    </div>
  );
}

export function Panel({ title, children, className = '' }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card p-5 ${className}`}>
      <h2 className="mb-4 text-base font-bold">{title}</h2>
      {children}
    </section>
  );
}

export function KV({ rows }: { rows: [string, React.ReactNode, ('good' | 'bad' | 'strong')?][] }) {
  return (
    <dl className="divide-y divide-slate-100 text-sm">
      {rows.map(([k, v, tone], i) => (
        <div key={i} className="flex items-baseline justify-between gap-4 py-2">
          <dt className="text-slate-700">{k}</dt>
          <dd className={`text-right font-semibold tabular-nums ${tone === 'good' ? 'text-emerald-700' : tone === 'bad' ? 'text-red-700' : 'text-ink'} ${tone === 'strong' ? 'text-base' : ''}`}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Unavailable({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg bg-lightgrey px-3 py-2 text-sm text-slate-700">{children}</p>;
}

export const tone = (v: number | null | undefined): 'good' | 'bad' | undefined => (v === null || v === undefined ? undefined : v >= 0 ? 'good' : 'bad');
