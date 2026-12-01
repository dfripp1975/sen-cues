import { Component, ReactNode, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Star, RotateCcw, Sparkles, Save, Printer, Download, Lock, ChevronDown, FolderOpen } from 'lucide-react';
import { ToolDef, toolById, toolBySlug } from '@/registry/tools';
import { categoryById } from '@/registry/categories';
import { TOOL_CONTENT } from '@/content/toolContent';
import { TOOL_COMPONENTS } from '@/tools/components';
import { ToolBridge, ToolOutput } from '@/tools/framework';
import { Breadcrumbs, Checkbox, Modal, Notice, useToast } from '@/components/ui';
import { CategoryIcon } from '@/components/Icon';
import { usePrefs, useFormat } from '@/hooks/usePrefs';
import { useProjects, useProject } from '@/hooks/useData';
import { recordRecent, savePrefs, toggleFavourite } from '@/storage/prefs';
import { saveProject, saveTemplate } from '@/storage/repo';
import { usePremium } from '@/premium/PremiumContext';
import { exportCsv, exportPdf, exportXlsx } from '@/lib/export/exporters';
import { NotFound } from './NotFound';

class ToolErrorBoundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <Notice tone="error" title="This tool could not load">If you have just activated or renewed premium access, refresh the page. Otherwise check your connection and try again.</Notice>
    ) : (
      this.props.children
    );
  }
}

export function ToolLoading() {
  return <div className="card animate-pulse p-8 text-sm text-slate" role="status">Loading tool…</div>;
}

export function PremiumGate({ tool }: { tool: ToolDef }) {
  const { entitlement, loading } = usePremium();
  return (
    <div className="card overflow-hidden">
      <div className="bg-midnight p-6 text-white sm:p-8">
        <span className="badge-premium"><Lock size={12} /> Premium tool</span>
        <h2 className="mt-3 text-2xl font-bold text-white">Unlock the {tool.name}</h2>
        <p className="mt-2 max-w-2xl text-slate-300">{tool.description}</p>
        {!loading && entitlement.status === 'expired' && <p className="mt-3 rounded-lg bg-amber-400/20 px-3 py-2 text-sm text-amber-100">Your membership has expired. Your projects are still saved on this device.</p>}
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/pricing" className="btn-primary">See premium options</Link>
          <Link to="/restore" className="btn btn-outline border-white/30 bg-transparent text-white hover:bg-white/10">I have a licence key</Link>
        </div>
      </div>
      <div className="grid gap-4 p-6 sm:grid-cols-3 sm:p-8">
        {['One-off payments — no automatic renewal', 'Your event data stays on your device', 'PDF, Excel and CSV exports'].map((t) => <p key={t} className="text-sm text-slate-700">✓ {t}</p>)}
      </div>
    </div>
  );
}

function ExportMenu({ tool, onExport }: { tool: ToolDef; onExport: (f: 'csv' | 'xlsx' | 'pdf') => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  const formats = tool.exports.filter((f): f is 'csv' | 'xlsx' | 'pdf' => f === 'csv' || f === 'xlsx' || f === 'pdf');
  if (!formats.length) return null;
  const labels = { csv: 'CSV (.csv)', xlsx: 'Excel (.xlsx)', pdf: 'PDF report' };
  return (
    <div className="relative" ref={ref} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <button className="btn-outline btn-sm" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}><Download size={15} /> Export <ChevronDown size={14} /></button>
      {open && (
        <ul role="menu" className="absolute right-0 z-20 mt-1 w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-lift">
          {formats.map((f) => <li key={f} role="none"><button role="menuitem" className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-lightgrey" onClick={() => { setOpen(false); onExport(f); }}>{labels[f]}</button></li>)}
        </ul>
      )}
    </div>
  );
}

export function ToolPage({ slugOrId, inWorkspace = false }: { slugOrId: string; inWorkspace?: boolean }) {
  const t = toolBySlug(slugOrId) ?? toolById(slugOrId);
  if (!t) return <NotFound />;
  if (t.status !== 'available') return <PlannedTool tool={t} inWorkspace={inWorkspace} />;
  return <AvailableTool tool={t} inWorkspace={inWorkspace} />;
}


function PlannedTool({ tool, inWorkspace }: { tool: ToolDef; inWorkspace: boolean }) {
  const cat = categoryById(tool.category);
  return (
    <div className={inWorkspace ? '' : 'container-x py-10'}>
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Tools', to: '/tools' }, { label: cat.name, to: `/categories/${cat.slug}` }, { label: tool.name }]} />
      <div className="card mt-6 p-8">
        <span className="badge-planned">Planned feature</span>
        <h1 className="mt-3 text-2xl font-bold">{tool.name}</h1>
        <p className="mt-2 text-slate-700">{tool.description}</p>
        <p className="mt-4 text-sm text-slate">This tool is on the EventToolbox roadmap and is not available yet. It is not part of current membership benefits. Tools are added in stages based on what organisers need most.</p>
        <Link to={`/categories/${cat.slug}`} className="btn-dark mt-6">See available {cat.short.toLowerCase()} tools</Link>
      </div>
    </div>
  );
}

function AvailableTool({ tool, inWorkspace }: { tool: ToolDef; inWorkspace: boolean }) {
  const [params, setParams] = useSearchParams();
  const prefs = usePrefs();
  const { data: projects } = useProjects();
  const premium = usePremium();
  const toast = useToast();
  const bridge = useRef<ToolOutput | null>(null);
  const [mounted, setMounted] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [applyToo, setApplyToo] = useState(true);
  const [busy, setBusy] = useState(false);
  const projectId = params.get('event') ?? (mounted ? prefs.activeProjectId : null);
  const project = useProject(projectId);
  const fmt = useFormat(project?.currency);
  const today = useMemo(() => new Date(), []);
  const cat = categoryById(tool.category);
  const content = TOOL_CONTENT[tool.id];
  const C = TOOL_COMPONENTS[tool.id];
  const locked = tool.access === 'premium' && !premium.isPremium;
  const fav = prefs.favourites.includes(tool.id);
  const liveProjects = projects.filter((p) => !p.archived);

  useEffect(() => {
    setMounted(true);
    recordRecent(tool.id);
  }, [tool.id]);

  const chooseProject = (id: string) => {
    const next = new URLSearchParams(params);
    if (id) next.set('event', id);
    else next.delete('event');
    setParams(next, { replace: true });
    savePrefs({ activeProjectId: id || null });
  };

  const doExport = async (f: 'csv' | 'xlsx' | 'pdf') => {
    const r = bridge.current?.report();
    if (!r) return toast('Complete the required inputs first — there are no valid results to export yet.', 'error');
    setBusy(true);
    try {
      const meta = { toolId: tool.id, projectId: project?.id ?? null };
      if (f === 'csv') exportCsv(r, meta);
      else if (f === 'xlsx') await exportXlsx(r, meta);
      else await exportPdf(r, meta);
      toast('Download started');
    } catch {
      toast('The export could not be created. Please try again.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const doSave = async () => {
    if (!project || !bridge.current) return;
    try {
      const extra = applyToo && bridge.current.applyToProject ? bridge.current.applyToProject(project) : {};
      await saveProject({ ...project, ...extra, toolData: { ...project.toolData, [tool.id]: bridge.current.saveData() } });
      setSaveOpen(false);
      toast(`Saved to “${project.name || 'Untitled event'}”`);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not save', 'error');
    }
  };

  const doSaveTemplate = async () => {
    if (!bridge.current) return;
    const name = window.prompt('Name this template', `${tool.name} template`);
    if (!name) return;
    await saveTemplate({ toolId: tool.id, name: name.slice(0, 120), data: bridge.current.saveData() });
    toast('Template saved — find it under Saved Templates');
  };

  return (
    <div className={inWorkspace ? '' : 'container-x py-8 sm:py-10'}>
      <Breadcrumbs items={[{ label: inWorkspace ? 'Dashboard' : 'Home', to: inWorkspace ? '/app' : '/' }, { label: 'Tools', to: inWorkspace ? '/app/tools' : '/tools' }, { label: cat.name, to: inWorkspace ? `/app/tools?category=${cat.id}` : `/categories/${cat.slug}` }, { label: tool.name }]} />
      <header className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-midnight text-turquoise sm:flex"><CategoryIcon name={tool.icon} size={24} /></span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold sm:text-3xl">{tool.name}</h1>
              {tool.access === 'free' ? <span className="badge-free">Free</span> : <span className="badge-premium">Premium</span>}
            </div>
            <p className="mt-1 max-w-3xl text-slate-700">{tool.description}</p>
          </div>
        </div>
        <button className="btn-outline btn-sm no-print" aria-pressed={fav} onClick={() => { const on = toggleFavourite(tool.id); toast(on ? 'Added to favourites' : 'Removed from favourites', 'info'); }}>
          <Star size={15} className={fav ? 'fill-warning text-warning' : ''} /> {fav ? 'Favourite' : 'Add to favourites'}
        </button>
      </header>

      {!locked && (
        <div className="no-print mt-6 flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-card">
          <div className="flex min-w-[220px] flex-1 items-center gap-2">
            <FolderOpen size={18} className="shrink-0 text-turquoise-ink" aria-hidden="true" />
            <label htmlFor="project-select" className="sr-only">Event project</label>
            <select id="project-select" className="input max-w-xs" value={project?.id ?? ''} onChange={(e) => chooseProject(e.target.value)}>
              <option value="">No event project</option>
              {liveProjects.map((p) => <option key={p.id} value={p.id}>{p.name || 'Untitled event'}{p.isDemo ? ' (demo)' : ''}</option>)}
            </select>
            {!liveProjects.length && mounted && <Link to="/app/events/new" className="text-xs font-medium">Create an event</Link>}
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost btn-sm" onClick={() => bridge.current?.loadExample()}><Sparkles size={15} /> Load example</button>
            <button className="btn-ghost btn-sm" onClick={() => bridge.current?.reset()}><RotateCcw size={15} /> Reset</button>
            <button className="btn-outline btn-sm" disabled={!project} title={project ? undefined : 'Choose an event project first'} onClick={() => (bridge.current?.applyToProject ? setSaveOpen(true) : doSave())}><Save size={15} /> Save to event</button>
            <button className="btn-ghost btn-sm" onClick={doSaveTemplate}>Save as template</button>
            <button className="btn-ghost btn-sm" onClick={() => window.print()}><Printer size={15} /> Print</button>
            <ExportMenu tool={tool} onExport={doExport} />
          </div>
        </div>
      )}
      {busy && <p className="mt-2 text-sm text-slate" role="status">Preparing your download…</p>}
      {project?.isDemo && !locked && <p className="mt-2 text-xs text-slate">You are using the demonstration project. Delete it from My Events at any time.</p>}

      <div className="mt-6">
        {locked ? (
          premium.loading && mounted ? <ToolLoading /> : <PremiumGate tool={tool} />
        ) : C ? (
          <ToolErrorBoundary>
            <ToolBridge.Provider value={bridge}>
              <Suspense fallback={<ToolLoading />}>
                <C key={project?.id ?? 'none'} ctx={{ tool, project: project ?? null, fmt, today }} />
              </Suspense>
            </ToolBridge.Provider>
          </ToolErrorBoundary>
        ) : null}
      </div>

      <Modal open={saveOpen} onClose={() => setSaveOpen(false)} title={`Save to “${project?.name || 'event'}”`}
        footer={<><button className="btn-outline" onClick={() => setSaveOpen(false)}>Cancel</button><button className="btn-dark" onClick={doSave}>Save</button></>}>
        <p className="mb-4">Your inputs will be saved with this event so the tool reopens with them.</p>
        {bridge.current?.applyLabel && <Checkbox label={bridge.current.applyLabel} checked={applyToo} onChange={setApplyToo} hint="Other tools and the event dashboard use these shared details." />}
      </Modal>

      {content && <ToolContentSections tool={tool} inWorkspace={inWorkspace} />}
    </div>
  );
}

export function ToolContentSections({ tool, inWorkspace }: { tool: ToolDef; inWorkspace: boolean }) {
  const c = TOOL_CONTENT[tool.id];
  return (
    <div className="no-print mt-12 grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <section className="card p-6">
          <h2 className="text-xl font-bold">What this tool does</h2>
          <p className="mt-2 text-slate-700">{c.intro}</p>
          <h3 className="mt-6 font-semibold">How to use it</h3>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-slate-700">{c.howTo.map((h) => <li key={h}>{h}</li>)}</ol>
        </section>
        <section className="card p-6">
          <h2 className="text-xl font-bold">{c.example.title}</h2>
          <div className="mt-2 space-y-2 text-sm text-slate-700">{c.example.lines.map((l) => <p key={l}>{l}</p>)}</div>
        </section>
        <section className="card p-6">
          <h2 className="text-xl font-bold">Calculation methodology</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">{c.methodology.map((l) => <li key={l}>{l}</li>)}</ul>
          <h3 className="mt-6 font-semibold">Assumptions and limitations</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">{c.assumptions.map((l) => <li key={l}>{l}</li>)}</ul>
          <h3 className="mt-6 font-semibold">Common mistakes</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">{c.mistakes.map((l) => <li key={l}>{l}</li>)}</ul>
        </section>
        <section className="card p-6">
          <h2 className="text-xl font-bold">Frequently asked questions</h2>
          <div className="mt-3 divide-y divide-slate-100">
            {c.faqs.map((f) => (
              <details key={f.q} className="group py-3">
                <summary className="cursor-pointer list-none font-medium text-ink marker:hidden">{f.q}</summary>
                <p className="mt-2 text-sm text-slate-700">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
      <aside className="space-y-6">
        <section className="card p-6">
          <h2 className="font-bold">Related tools</h2>
          <ul className="mt-3 space-y-2">
            {tool.related.map((id) => toolById(id)).filter(Boolean).map((r) => (
              <li key={r!.id}><Link to={inWorkspace ? `/app/tools/${r!.slug}` : `/tools/${r!.slug}`} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm font-medium no-underline hover:bg-lightgrey"><span className="text-ink">{r!.name}</span>{r!.access === 'free' ? <span className="badge-free">Free</span> : <span className="badge-premium">Premium</span>}</Link></li>
            ))}
          </ul>
        </section>
        <section className="card p-6 text-sm text-slate-700">
          <h2 className="font-bold text-ink">Your data stays on your device</h2>
          <p className="mt-2">Inputs and saved projects are stored in your browser. Nothing you type into this tool is sent to our servers.</p>
        </section>
      </aside>
    </div>
  );
}
