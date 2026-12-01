import { useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Star, Trash2, FileDown, FileCode, Upload, Download, KeyRound, LogOut, Database } from 'lucide-react';
import { usePrefs, useFormat } from '@/hooks/usePrefs';
import { useDocuments, useDownloads, useProjects, useTemplates } from '@/hooks/useData';
import { toolById } from '@/registry/tools';
import { ToolCard } from '@/components/ToolCard';
import { EmptyState, Notice, SelectField, NumberField, Checkbox, useConfirm, useToast } from '@/components/ui';
import { deleteDocument, deleteTemplate, clearDownloads, saveProject, listProjects, saveDocument, getProject } from '@/storage/repo';
import { savePrefs, DEFAULT_PREFS, loadPrefs } from '@/storage/prefs';
import { downloadDocHtml, downloadDocPdf } from '@/documents/render';
import { validateBackup, MAX_IMPORT_BYTES } from '@/storage/backup';
import { storageMode, clearStore } from '@/storage/idb';
import { exportProjects } from './projectActions';
import { CURRENCIES, COUNTRIES } from '@/config/currencies';
import { usePremium, postJson, Entitlement } from '@/premium/PremiumContext';
import { PLANS } from '@shared/pricing';
import { KeyReveal } from '@/pages/Payments';
import { ToolsDirectory } from '@/pages/Tools';
import { ToolPage } from '@/pages/ToolPage';
import { uid, fmtMoney, fmtDate } from '@/lib/format';

const H = ({ title, sub }: { title: string; sub?: string }) => <div><h1 className="text-2xl font-extrabold">{title}</h1>{sub && <p className="mt-1 text-slate-700">{sub}</p>}</div>;

export function AppToolsPage() {
  return <ToolsDirectory basePath="/app/tools" inWorkspace />;
}
export function AppToolPage() {
  const { slug } = useParams();
  return <ToolPage slugOrId={slug ?? ''} inWorkspace />;
}

export function FavouritesPage() {
  const prefs = usePrefs();
  const tools = prefs.favourites.map(toolById).filter((t) => t && t.status === 'available');
  return (
    <div className="space-y-6"><H title="Favourite tools" sub="Star a tool on its page to add it here." />
      {tools.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{tools.map((t) => <ToolCard key={t!.id} tool={t!} basePath="/app/tools" />)}</div> : <EmptyState icon={<Star />} title="No favourites yet" action={<Link to="/app/tools" className="btn-dark">Browse tools</Link>}>Open any tool and select “Add to favourites”.</EmptyState>}
    </div>
  );
}

export function RecentPage() {
  const prefs = usePrefs();
  const fmt = useFormat();
  const items = prefs.recent.map((r) => ({ r, t: toolById(r.id) })).filter((x) => x.t && x.t.status === 'available');
  return (
    <div className="space-y-6"><H title="Recently used tools" />
      {items.length ? <ul className="card divide-y divide-slate-100">{items.map(({ r, t }) => <li key={r.id}><Link to={`/app/tools/${t!.slug}`} className="flex justify-between px-5 py-3 no-underline hover:bg-lightgrey"><span className="font-medium text-ink">{t!.name}</span><span className="text-sm text-slate">{fmt.date(new Date(r.at))}</span></Link></li>)}</ul> : <EmptyState title="Nothing yet">Tools you open will be listed here.</EmptyState>}
      {items.length > 0 && <button className="btn-outline btn-sm" onClick={() => savePrefs({ recent: [] })}>Clear history</button>}
    </div>
  );
}

export function SavedDocumentsPage() {
  const { data } = useDocuments();
  const { data: projects } = useProjects();
  const fmt = useFormat();
  const confirm = useConfirm();
  return (
    <div className="space-y-6"><H title="Saved documents" sub="Snapshots of documents you generated. They are stored on this device." />
      {data.length ? (
        <ul className="card divide-y divide-slate-100">{data.map((d) => (
          <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
            <span><span className="font-medium">{d.title}</span><span className="block text-xs text-slate">{fmt.date(new Date(d.createdAt))}{d.projectId ? ` · ${projects.find((p) => p.id === d.projectId)?.name ?? 'Deleted event'}` : ''}</span></span>
            <span className="flex gap-1">
              <button className="btn-outline btn-sm" onClick={() => downloadDocPdf([d.doc], d.doc.meta.title, { projectId: d.projectId })}><FileDown size={14} /> PDF</button>
              <button className="btn-ghost btn-sm" onClick={() => downloadDocHtml([d.doc], d.doc.meta.title, { projectId: d.projectId })}><FileCode size={14} /> HTML</button>
              <button className="btn-ghost btn-sm text-danger" aria-label={`Delete ${d.title}`} onClick={async () => (await confirm({ title: 'Delete document?', message: 'This saved snapshot will be removed from this device.', confirmLabel: 'Delete', danger: true })) && deleteDocument(d.id)}><Trash2 size={14} /></button>
            </span>
          </li>))}</ul>
      ) : <EmptyState title="No saved documents" action={<Link to="/app/tools/complete-event-document-pack" className="btn-dark">Create event documents</Link>}>Use “Save snapshot” in a document tool to keep a copy here.</EmptyState>}
    </div>
  );
}

export function SavedTemplatesPage() {
  const { data } = useTemplates();
  const fmt = useFormat();
  const confirm = useConfirm();
  const toast = useToast();
  const { data: projects } = useProjects();
  const [target, setTarget] = useState('');
  const apply = async (toolId: string, d: unknown) => {
    const p = target ? await getProject(target) : null;
    if (!p) return toast('Choose an event to apply the template to', 'error');
    await saveProject({ ...p, toolData: { ...p.toolData, [toolId]: d } });
    toast('Template applied — open the tool for that event to see it');
  };
  return (
    <div className="space-y-6"><H title="Saved templates" sub="Reusable tool inputs saved with “Save as template”." />
      {data.length > 0 && <div className="max-w-sm"><SelectField label="Apply templates to event" value={target} onChange={setTarget} options={[{ value: '', label: 'Choose an event…' }, ...projects.filter((p) => !p.archived).map((p) => ({ value: p.id, label: p.name || 'Untitled event' }))]} /></div>}
      {data.length ? <ul className="card divide-y divide-slate-100">{data.map((t) => { const tool = toolById(t.toolId); return (
        <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"><span><span className="font-medium">{t.name}</span><span className="block text-xs text-slate">{tool?.name ?? t.toolId} · {fmt.date(new Date(t.createdAt))}</span></span>
          <span className="flex gap-1"><button className="btn-outline btn-sm" onClick={() => apply(t.toolId, t.data)} disabled={!target}>Apply to event</button>{tool && <Link to={`/app/tools/${tool.slug}${target ? `?event=${target}` : ''}`} className="btn-ghost btn-sm">Open tool</Link>}
            <button className="btn-ghost btn-sm text-danger" aria-label={`Delete ${t.name}`} onClick={async () => (await confirm({ title: 'Delete template?', message: 'This template will be removed.', confirmLabel: 'Delete', danger: true })) && deleteTemplate(t.id)}><Trash2 size={14} /></button></span></li>); })}</ul>
        : <EmptyState title="No saved templates">Open a tool, enter your usual inputs and choose “Save as template”.</EmptyState>}
    </div>
  );
}

export function DownloadsPage() {
  const { data } = useDownloads();
  const fmt = useFormat();
  return (
    <div className="space-y-6"><H title="Downloads and exports" sub="A record of files you downloaded on this device. The files themselves are in your device’s downloads folder." />
      {data.length ? <><div className="card overflow-x-auto"><table className="table-etb"><thead><tr><th>File</th><th>Format</th><th>Tool</th><th>Date</th></tr></thead><tbody>{data.map((d) => <tr key={d.id}><td className="break-all">{d.filename}</td><td className="uppercase">{d.format}</td><td>{d.toolId ? toolById(d.toolId)?.name ?? d.toolId : '—'}</td><td>{fmt.date(new Date(d.at))}</td></tr>)}</tbody></table></div><button className="btn-outline btn-sm" onClick={clearDownloads}>Clear history</button></>
        : <EmptyState title="No downloads yet">Exports from tools and documents will be listed here.</EmptyState>}
    </div>
  );
}

export function ImportExportPage() {
  const { data: projects } = useProjects();
  const prefs = usePrefs();
  const fmt = useFormat();
  const toast = useToast();
  const confirm = useConfirm();
  const fileRef = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<{ ok: boolean; messages: string[] } | null>(null);
  const [replace, setReplace] = useState(false);
  const onFile = async (f: File) => {
    setResult(null);
    if (f.size > MAX_IMPORT_BYTES) return setResult({ ok: false, messages: ['This file is too large to be an EventToolbox backup.'] });
    const v = validateBackup(await f.text());
    if (!v.ok) return setResult({ ok: false, messages: v.errors });
    const existing = new Set((await listProjects()).map((p) => p.id));
    const clashes = v.projects.filter((p) => existing.has(p.id)).length;
    if (!(await confirm({ title: 'Import this backup?', message: <>Found {v.projects.length} project(s) and {v.documents.length} document(s).{clashes > 0 && <> {clashes} already exist on this device and will be {replace ? 'replaced' : 'imported as copies'}.</>}</>, confirmLabel: 'Import' }))) return;
    let n = 0;
    for (const p of v.projects) {
      const copy = existing.has(p.id) && !replace;
      await saveProject(copy ? { ...p, id: uid('evt_'), name: `${p.name} (imported)` } : p);
      n++;
    }
    for (const d of v.documents) await saveDocument({ projectId: d.projectId, templateId: d.templateId, title: d.title, doc: d.doc });
    setResult({ ok: true, messages: [`Imported ${n} project(s) and ${v.documents.length} document(s).`, ...v.errors] });
    toast('Import complete');
  };
  return (
    <div className="max-w-3xl space-y-6"><H title="Import and export projects" />
      <Notice tone="warning" title="Please read">
        <ul className="list-disc space-y-1 pl-5"><li>Event projects are stored on this device and browser only.</li><li>They do not synchronise automatically across devices.</li><li>Clearing browser data may remove saved projects.</li><li>Regular backups are recommended.</li><li>Exported files may contain confidential event information — store them securely.</li></ul>
      </Notice>
      <section className="card space-y-3 p-6"><h2 className="font-bold">Export</h2><p className="text-sm text-slate-700">Last backup: {prefs.lastBackupAt ? fmt.date(new Date(prefs.lastBackupAt)) : 'never'}. Storage: {storageMode() === 'indexeddb' ? 'browser database (persistent)' : 'temporary (memory only)'}.</p>
        <div className="flex flex-wrap gap-2"><button className="btn-dark" disabled={!projects.length} onClick={() => exportProjects(projects, 'all-projects').then(() => toast('Backup downloaded'))}><Download size={16} /> Export all projects ({projects.length})</button></div>
        <p className="text-xs text-slate">Export a single event from its workspace or from My Events.</p>
      </section>
      <section className="card space-y-3 p-6"><h2 className="font-bold">Import</h2><p className="text-sm text-slate-700">Choose a .json backup made by EventToolbox. Files are checked before anything changes.</p>
        <Checkbox label="Replace projects that already exist on this device" hint="Otherwise they are imported as copies" checked={replace} onChange={setReplace} />
        <button className="btn-outline" onClick={() => fileRef.current?.click()}><Upload size={16} /> Choose backup file</button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Backup file" onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ''; }} />
        {result && <Notice tone={result.ok ? 'success' : 'error'}><ul className="list-disc pl-5">{result.messages.map((m, i) => <li key={i}>{m}</li>)}</ul></Notice>}
      </section>
    </div>
  );
}

export function MembershipPage() {
  const { entitlement, isPremium, devPreview, refresh, config, setEntitlement } = usePremium();
  const toast = useToast();
  const confirm = useConfirm();
  const [newKey, setNewKey] = useState<{ key: string; ent?: Entitlement } | null>(null);
  const fmt = useFormat();
  const rotate = async () => {
    if (!(await confirm({ title: 'Generate a replacement key?', message: 'Your old key will stop working and other browsers will be signed out. This browser stays signed in.', confirmLabel: 'Generate new key' }))) return;
    const r = await postJson<{ licenceKey?: string; entitlement?: Entitlement; error?: string }>('/api/licence/rotate-key', {});
    if (r.data?.licenceKey) { setNewKey({ key: r.data.licenceKey, ent: r.data.entitlement }); if (r.data.entitlement) setEntitlement(r.data.entitlement); }
    else toast(r.data?.error ?? 'Could not generate a new key', 'error');
  };
  const signOut = async () => {
    await postJson('/api/licence/signout', {});
    await refresh();
    toast('Signed out of premium on this browser');
  };
  return (
    <div className="max-w-3xl space-y-6"><H title="Licence and membership" />
      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-sm text-slate">Current access</p><p className="text-xl font-bold">{entitlement.premium ? (entitlement.dev ? 'Development licence' : entitlement.plan ? PLANS[entitlement.plan].name : 'Premium') : devPreview ? 'Development preview (local only)' : entitlement.status === 'expired' ? 'Expired' : entitlement.status === 'refunded' ? 'Refunded' : entitlement.status === 'revoked' ? 'Revoked' : 'Free plan'}</p></div>
          {isPremium ? <span className="badge-premium">Premium active</span> : <Link to="/pricing" className="btn-primary">Get premium</Link>}
        </div>
        {entitlement.premium && <dl className="mt-4 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-slate">Access until</dt><dd className="font-medium">{entitlement.expiresAt ? fmt.date(new Date(entitlement.expiresAt)) : 'Lifetime of the core product'}</dd></div><div><dt className="text-slate">Licence key</dt><dd className="font-medium">{entitlement.keyHint ? `…${entitlement.keyHint}` : '—'}</dd></div></dl>}
        {entitlement.status === 'expired' && <Notice tone="warning">Your access has ended. Your projects remain on this device. <Link to="/pricing">Buy again</Link> — nothing renews automatically.</Notice>}
        {devPreview && <p className="mt-3 text-xs text-amber-800">Development preview is a local toggle that only exists in development builds. It does not grant server access to premium files.</p>}
      </section>
      {newKey && <KeyReveal licenceKey={newKey.key} entitlement={newKey.ent} />}
      <section className="card space-y-3 p-6"><h2 className="font-bold">Manage</h2>
        <div className="flex flex-wrap gap-2">
          {entitlement.premium && !entitlement.dev && <button className="btn-outline" onClick={rotate}><KeyRound size={16} /> Generate replacement key</button>}
          {entitlement.premium && <button className="btn-ghost" onClick={signOut}><LogOut size={16} /> Sign out on this browser</button>}
          {!entitlement.premium && <Link to="/restore" className="btn-outline"><KeyRound size={16} /> Enter a licence key</Link>}
        </div>
        {config?.devUnlockAvailable && !entitlement.premium && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm"><p className="font-semibold">Development environment</p><p className="mt-1">Unlock premium tools for local testing. This endpoint is disabled in production.</p>
            <button className="btn-outline btn-sm mt-2" onClick={async () => { const r = await postJson('/api/dev/unlock', {}); if (r.ok) { await refresh(); toast('Dev licence active'); } else toast('Dev unlock failed — check .dev.vars', 'error'); }}>Unlock (development only)</button></div>
        )}
      </section>
    </div>
  );
}

export function SettingsPage() {
  const p = usePrefs();
  const toast = useToast();
  const confirm = useConfirm();
  const example = useMemo(() => ({ money: fmtMoney(-1234.5, p), date: fmtDate('2026-12-31', p) }), [p]);
  return (
    <div className="max-w-3xl space-y-6"><H title="Settings" sub="Preferences are stored in this browser." />
      <section className="card grid gap-4 p-6 sm:grid-cols-2">
        <h2 className="font-bold sm:col-span-2">Region and formatting</h2>
        <SelectField label="Default currency" value={p.currency} onChange={(v) => savePrefs({ currency: v })} options={CURRENCIES.map((c) => ({ value: c.code, label: `${c.code} — ${c.name}` }))} hint="Used for new events. Each event can have its own currency. Currencies are never converted automatically." />
        <SelectField label="Country" value={p.country} onChange={(v) => savePrefs({ country: v })} options={COUNTRIES.map((c) => ({ value: c, label: c }))} />
        <SelectField label="Number format" value={p.locale} onChange={(v) => savePrefs({ locale: v })} options={[['en-GB', '1,234.56 (UK)'], ['en-US', '1,234.56 (US)'], ['de-DE', '1.234,56 (Germany)'], ['fr-FR', '1 234,56 (France)'], ['de-CH', "1'234.56 (Switzerland)"], ['en-IN', '1,23,456.78 (India)'], ['ja-JP', '1,234 (Japan)']].map(([value, label]) => ({ value, label }))} />
        <SelectField label="Date format" value={p.dateFormat} onChange={(v) => savePrefs({ dateFormat: v })} options={[{ value: 'locale', label: 'Automatic (e.g. 31 Dec 2026)' }, { value: 'dd/mm/yyyy', label: 'DD/MM/YYYY' }, { value: 'mm/dd/yyyy', label: 'MM/DD/YYYY' }, { value: 'yyyy-mm-dd', label: 'YYYY-MM-DD' }]} />
        <SelectField label="Time format" value={p.timeFormat} onChange={(v) => savePrefs({ timeFormat: v })} options={[{ value: '24h', label: '24-hour (14:30)' }, { value: '12h', label: '12-hour (2:30pm)' }]} />
        <SelectField label="Measurements" value={p.measurement} onChange={(v) => savePrefs({ measurement: v })} options={[{ value: 'metric', label: 'Metric (metres)' }, { value: 'imperial', label: 'Imperial (feet)' }]} />
        <NumberField label="Default tax / VAT rate" suffix="%" value={p.defaultTaxPercent} onChange={(v) => savePrefs({ defaultTaxPercent: v ?? 0 })} hint="A convenience default only — it does not determine your tax obligations." />
        <p className="text-sm text-slate sm:col-span-2">Preview: {example.money} · {example.date}</p>
      </section>
      {import.meta.env.DEV && (
        <section className="card space-y-3 border-amber-300 p-6"><h2 className="font-bold">Developer options (development builds only)</h2>
          <Checkbox label="Preview premium tools locally" hint="UI-only preview for building tools. Not present in production builds." checked={p.devPremiumPreview} onChange={(v) => savePrefs({ devPremiumPreview: v })} />
        </section>
      )}
      <section className="card space-y-3 p-6"><h2 className="font-bold">Data on this device</h2>
        <p className="flex items-center gap-2 text-sm text-slate-700"><Database size={16} /> Storage: {storageMode() === 'indexeddb' ? 'browser database (persistent)' : 'temporary (memory only)'}</p>
        <div className="flex flex-wrap gap-2">
          <Link to="/app/backup" className="btn-outline">Back up projects</Link>
          <button className="btn-ghost" onClick={async () => { if (await confirm({ title: 'Reset preferences?', message: 'Favourites, recent tools and formatting preferences will be reset. Projects are not affected.', confirmLabel: 'Reset' })) { savePrefs({ ...DEFAULT_PREFS, lastBackupAt: loadPrefs().lastBackupAt }); toast('Preferences reset'); } }}>Reset preferences</button>
          <button className="btn-danger" onClick={async () => { if (await confirm({ title: 'Delete ALL local data?', message: 'Every event project, saved document, template and download record on this device will be permanently deleted. Export a backup first. This cannot be undone.', confirmLabel: 'Delete everything', danger: true })) { for (const s of ['projects', 'documents', 'templates', 'downloads'] as const) await clearStore(s); savePrefs({ activeProjectId: null }); toast('All local data deleted'); window.location.reload(); } }}><Trash2 size={16} /> Delete all local data</button>
        </div>
      </section>
    </div>
  );
}
