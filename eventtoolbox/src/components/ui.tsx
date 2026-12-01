import { ReactNode, useEffect, useId, useRef, useState, createContext, useContext, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Info, XCircle, ChevronRight, X, CheckCircle2 } from 'lucide-react';
import type { Issue } from '@/engines/common';
import type { RichSection } from '@/content/richtext';

// ------------------------------------------------------------------ fields

interface BaseFieldProps {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
}

/** Number input that keeps the raw text while typing and reports null when blank. */
export function NumberField({ label, hint, error, value, onChange, min, max, step = 'any', prefix, suffix, className = '', placeholder, integer }: BaseFieldProps & {
  value: number | null;
  onChange: (v: number | null) => void;
  min?: number;
  max?: number;
  step?: number | 'any';
  prefix?: string;
  suffix?: string;
  placeholder?: string;
  integer?: boolean;
}) {
  const id = useId();
  const [text, setText] = useState(value === null || value === undefined ? '' : String(value));
  const last = useRef(value);
  useEffect(() => {
    if (value !== last.current) {
      setText(value === null || value === undefined ? '' : String(value));
      last.current = value;
    }
  }, [value]);
  return (
    <div className={className}>
      <label htmlFor={id} className="label">{label}</label>
      <div className="relative">
        {prefix && <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate">{prefix}</span>}
        <input
          id={id}
          type="text"
          inputMode={integer ? 'numeric' : 'decimal'}
          className={`input ${prefix ? 'pl-8' : ''} ${suffix ? 'pr-10' : ''} ${error ? 'input-error' : ''}`}
          value={text}
          placeholder={placeholder}
          aria-invalid={!!error}
          aria-describedby={error ? id + '-err' : hint ? id + '-hint' : undefined}
          onChange={(e) => {
            const t = e.target.value;
            if (!/^-?[\d,]*\.?\d*$/.test(t.replace(/\s/g, ''))) return;
            setText(t);
            const n = t.trim() === '' || t === '-' || t === '.' ? null : Number(t.replace(/[,\s]/g, ''));
            const v = n !== null && Number.isFinite(n) ? n : null;
            last.current = v;
            onChange(v);
          }}
          data-min={min}
          data-max={max}
          data-step={step}
        />
        {suffix && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-slate">{suffix}</span>}
      </div>
      {error ? <p id={id + '-err'} className="mt-1 text-xs font-medium text-danger" role="alert">{error}</p> : hint ? <p id={id + '-hint'} className="hint">{hint}</p> : null}
    </div>
  );
}

export function TextField({ label, hint, error, value, onChange, type = 'text', className = '', placeholder, required, maxLength = 500, autoComplete }: BaseFieldProps & {
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
  autoComplete?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="label">{label}{required && <span className="text-danger" aria-hidden="true"> *</span>}</label>
      <input id={id} type={type} className={`input ${error ? 'input-error' : ''}`} value={value} placeholder={placeholder} required={required} maxLength={maxLength} autoComplete={autoComplete}
        aria-invalid={!!error} aria-describedby={error ? id + '-err' : hint ? id + '-hint' : undefined} onChange={(e) => onChange(e.target.value)} />
      {error ? <p id={id + '-err'} className="mt-1 text-xs font-medium text-danger" role="alert">{error}</p> : hint ? <p id={id + '-hint'} className="hint">{hint}</p> : null}
    </div>
  );
}

export function TextArea({ label, hint, value, onChange, rows = 4, className = '', maxLength = 20000, placeholder }: BaseFieldProps & { value: string; onChange: (v: string) => void; rows?: number; maxLength?: number; placeholder?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="label">{label}</label>
      <textarea id={id} className="input" rows={rows} value={value} maxLength={maxLength} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} aria-describedby={hint ? id + '-hint' : undefined} />
      {hint && <p id={id + '-hint'} className="hint">{hint}</p>}
    </div>
  );
}

export function SelectField<T extends string>({ label, hint, value, onChange, options, className = '' }: BaseFieldProps & { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="label">{label}</label>
      <select id={id} className="input" value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

export function Checkbox({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <input id={id} type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 rounded border-slate-300 accent-[#0D9488]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <label htmlFor={id} className="text-sm text-ink">
        {label}
        {hint && <span className="block text-xs text-slate">{hint}</span>}
      </label>
    </div>
  );
}

export function Segmented<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="inline-flex flex-wrap rounded-xl border border-slate-300 bg-white p-1">
        {options.map((o) => (
          <label key={o.value} className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium ${value === o.value ? 'bg-midnight text-white' : 'text-ink hover:bg-lightgrey'}`}>
            <input type="radio" className="sr-only" checked={value === o.value} onChange={() => onChange(o.value)} />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

// ---------------------------------------------------------------- display

export function Stat({ label, value, sub, tone = 'default', big }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'default' | 'good' | 'bad' | 'warn' | 'brand'; big?: boolean }) {
  const tones = {
    default: 'bg-white border-slate-200',
    good: 'bg-emerald-50 border-emerald-200',
    bad: 'bg-red-50 border-red-200',
    warn: 'bg-amber-50 border-amber-200',
    brand: 'bg-midnight border-midnight text-white',
  };
  const valueTone = { default: 'text-ink', good: 'text-emerald-800', bad: 'text-red-700', warn: 'text-amber-900', brand: 'text-turquoise' };
  return (
    <div className={`rounded-xl border p-4 ${tones[tone]}`}>
      <div className={`text-xs font-semibold uppercase tracking-wide ${tone === 'brand' ? 'text-slate-300' : 'text-slate'}`}>{label}</div>
      <div className={`mt-1 font-bold tabular-nums ${big ? 'text-3xl' : 'text-xl'} ${valueTone[tone]}`}>{value}</div>
      {sub && <div className={`mt-1 text-xs ${tone === 'brand' ? 'text-slate-300' : 'text-slate'}`}>{sub}</div>}
    </div>
  );
}

export function IssueList({ issues }: { issues: Issue[] }) {
  if (!issues.length) return null;
  return (
    <ul className="space-y-2" aria-live="polite">
      {issues.map((i, k) => {
        const Icon = i.level === 'error' ? XCircle : i.level === 'warning' ? AlertTriangle : Info;
        const cls = i.level === 'error' ? 'border-red-200 bg-red-50 text-red-800' : i.level === 'warning' ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-sky-200 bg-sky-50 text-sky-900';
        return (
          <li key={k} className={`flex gap-2 rounded-lg border px-3 py-2 text-sm ${cls}`} role={i.level === 'error' ? 'alert' : undefined}>
            <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{i.message}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function Notice({ tone = 'info', children, title }: { tone?: 'info' | 'warning' | 'success' | 'error'; children: ReactNode; title?: string }) {
  const map = {
    info: ['border-sky-200 bg-sky-50 text-sky-900', Info],
    warning: ['border-amber-200 bg-amber-50 text-amber-900', AlertTriangle],
    success: ['border-emerald-200 bg-emerald-50 text-emerald-900', CheckCircle2],
    error: ['border-red-200 bg-red-50 text-red-800', XCircle],
  } as const;
  const [cls, Icon] = map[tone];
  return (
    <div className={`flex gap-3 rounded-xl border p-4 text-sm ${cls}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div>
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? 'mt-1' : ''}>{children}</div>
      </div>
    </div>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="no-print">
      <ol className="flex flex-wrap items-center gap-1 text-sm text-slate">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <ChevronRight size={14} aria-hidden="true" />}
            {it.to ? <Link to={it.to} className="text-slate hover:text-ink hover:underline">{it.label}</Link> : <span aria-current="page" className="font-medium text-ink">{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function SectionCard({ title, children, actions, className = '', id }: { title?: ReactNode; children: ReactNode; actions?: ReactNode; className?: string; id?: string }) {
  return (
    <section className={`card p-5 sm:p-6 ${className}`} id={id} aria-labelledby={title && id ? id + '-h' : undefined}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title && <h2 id={id ? id + '-h' : undefined} className="text-lg font-bold">{title}</h2>}
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/** Render RichSection content (paragraphs and "- " / "1. " lists). */
export function RichText({ sections, headingLevel = 2 }: { sections: RichSection[]; headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <div className="prose-etb">
      {sections.map((s, i) => {
        const groups: { type: 'p' | 'ul' | 'ol'; items: string[] }[] = [];
        for (const line of s.body) {
          const type = line.startsWith('- ') ? 'ul' : /^\d+\.\s/.test(line) ? 'ol' : 'p';
          const text = type === 'ul' ? line.slice(2) : type === 'ol' ? line.replace(/^\d+\.\s/, '') : line;
          const last = groups[groups.length - 1];
          if (type !== 'p' && last?.type === type) last.items.push(text);
          else groups.push({ type, items: [text] });
        }
        return (
          <div key={i}>
            {s.h && <H>{s.h}</H>}
            {groups.map((g, k) =>
              g.type === 'p' ? <p key={k}>{g.items[0]}</p> : g.type === 'ul' ? <ul key={k}>{g.items.map((x, j) => <li key={j}>{x}</li>)}</ul> : <ol key={k}>{g.items.map((x, j) => <li key={j}>{x}</li>)}</ol>,
            )}
          </div>
        );
      })}
    </div>
  );
}

// ----------------------------------------------------------- dialogs/toasts

export function Modal({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const node = ref.current;
    const focusables = () => node?.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])') ?? [];
    focusables()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab') {
        const f = [...focusables()];
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) {
          e.preventDefault();
          f[f.length - 1].focus();
        } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
          e.preventDefault();
          f[0].focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-midnight/60 p-4 sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-2xl bg-white p-6 shadow-lift">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-lg font-bold">{title}</h2>
          <button className="btn-ghost btn-sm" onClick={onClose} aria-label="Close dialog"><X size={18} /></button>
        </div>
        <div className="text-sm text-slate-700">{children}</div>
        {footer && <div className="mt-6 flex flex-wrap justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

type ConfirmOpts = { title: string; message: ReactNode; confirmLabel?: string; danger?: boolean };
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<boolean>>(async () => false);
type ToastT = { id: number; text: string; tone: 'success' | 'error' | 'info' };
const ToastCtx = createContext<(text: string, tone?: ToastT['tone']) => void>(() => {});

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const [toasts, setToasts] = useState<ToastT[]>([]);
  const confirm = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setOpts({ ...o, resolve })), []);
  const toast = useCallback((text: string, tone: ToastT['tone'] = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);
  const close = (v: boolean) => {
    opts?.resolve(v);
    setOpts(null);
  };
  return (
    <ConfirmCtx.Provider value={confirm}>
      <ToastCtx.Provider value={toast}>
        {children}
        <Modal open={!!opts} onClose={() => close(false)} title={opts?.title ?? ''}
          footer={<><button className="btn-outline" onClick={() => close(false)}>Cancel</button><button className={opts?.danger ? 'btn-danger' : 'btn-dark'} onClick={() => close(true)}>{opts?.confirmLabel ?? 'Confirm'}</button></>}>
          {opts?.message}
        </Modal>
        <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2" aria-live="polite" role="status">
          {toasts.map((t) => (
            <div key={t.id} className={`pointer-events-auto rounded-xl px-4 py-3 text-sm font-medium shadow-lift ${t.tone === 'error' ? 'bg-danger text-white' : t.tone === 'info' ? 'bg-deepnavy text-white' : 'bg-midnight text-white'}`}>
              {t.text}
            </div>
          ))}
        </div>
      </ToastCtx.Provider>
    </ConfirmCtx.Provider>
  );
}

export const useConfirm = () => useContext(ConfirmCtx);
export const useToast = () => useContext(ToastCtx);

export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
      {icon && <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-lightgrey text-turquoise-ink">{icon}</div>}
      <h3 className="font-semibold">{title}</h3>
      {children && <div className="mx-auto mt-1 max-w-md text-sm text-slate">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ProgressBar({ value, label }: { value: number | null; label: string }) {
  const v = value === null ? 0 : Math.max(0, Math.min(100, value));
  return (
    <div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-lightgrey" role="progressbar" aria-label={label} aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-turquoise-dark" style={{ width: `${v}%` }} />
      </div>
    </div>
  );
}
