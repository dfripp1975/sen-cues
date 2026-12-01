import { useMemo, useState } from 'react';
import { FileDown, FileCode, Save } from 'lucide-react';
import { DOC_TEMPLATES } from '@/documents/templates';
import { applyOverrides, buildDocContext } from '@/documents/context';
import { docIncomplete } from '@/documents/model';
import { downloadDocHtml, downloadDocPdf } from '@/documents/render';
import { defaultDocSettings } from '@/storage/migrations';
import { saveDocument } from '@/storage/repo';
import type { DocSettings } from '@/storage/types';
import { Checkbox, Stat, useToast } from '@/components/ui';
import { Panel, ToolProps, useToolOutput, useToolState } from '../framework';
import { DocDetailsForm, DocPreview } from './docShared';

type S = { ds: DocSettings; selected: string[] };

export default function DocumentPack({ ctx }: ToolProps) {
  const toast = useToast();
  const [s, set, ctl] = useToolState<S>(ctx, { ds: defaultDocSettings(), selected: DOC_TEMPLATES.map((t) => t.id) }, (p) => ({ ds: p.docSettings }));
  const [view, setView] = useState<string>(DOC_TEMPLATES[0].id);
  const context = useMemo(() => buildDocContext(ctx.project, s.ds, ctx.fmt), [ctx.project, s.ds, ctx.fmt]);
  const docs = useMemo(() => DOC_TEMPLATES.filter((t) => s.selected.includes(t.id)).map((t) => applyOverrides(t.build(context), s.ds.overrides[t.id])), [context, s]);
  const current = docs.find((d) => d.id === view) ?? docs[0];
  const status = docs.map((d) => ({ d, ...docIncomplete(d) }));
  const setOverride = (docId: string, sid: string, text: string | undefined) => {
    const cur = { ...(s.ds.overrides[docId] ?? {}) };
    if (text === undefined) delete cur[sid];
    else cur[sid] = text;
    set({ ds: { ...s.ds, overrides: { ...s.ds.overrides, [docId]: cur } } });
  };
  const title = `Event Document Pack`;
  const meta = { toolId: ctx.tool.id, projectId: ctx.project?.id ?? null };
  useToolOutput({
    saveData: () => ({ selected: s.selected }),
    reset: () => ctl.replace({ ds: ctx.project?.docSettings ?? defaultDocSettings(), selected: DOC_TEMPLATES.map((t) => t.id) }),
    loadExample: () => ctl.replace({ selected: DOC_TEMPLATES.map((t) => t.id), ds: { ...defaultDocSettings(), company: 'Example Events Ltd', preparedBy: 'Jordan Lee', version: '1.0', eventManager: 'Jordan Lee', dutyManager: 'Sam Patel', firstAidProvider: 'Venue first aid team', emergencyContact: 'Duty manager mobile', assemblyPoint: 'Car park B', nearestHospital: 'City General Hospital', travelInfo: '10 minutes’ walk from the railway station. Limited parking on site.', accessInfo: 'Step-free access throughout; accessible toilets on each floor.' } }),
    applyLabel: 'Save these document details and edits with the event (shared with the Event Management Plan)',
    applyToProject: () => ({ docSettings: s.ds }),
    report: () => null,
  });
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Documents selected" value={docs.length} tone="brand" />
        <Stat label="Sections needing input" value={status.reduce((a, x) => a + x.input.length, 0)} tone={status.some((x) => x.input.length) ? 'warn' : 'good'} />
        <Stat label="Documents needing competent review" value={status.filter((x) => x.review.length).length} />
      </div>
      <div className="no-print flex flex-wrap gap-2">
        <button className="btn-dark" disabled={!docs.length} onClick={() => downloadDocPdf(docs, title, meta).then(() => toast('Download started')).catch(() => toast('PDF could not be created', 'error'))}><FileDown size={16} /> Download complete pack (PDF)</button>
        <button className="btn-outline" disabled={!docs.length} onClick={() => downloadDocHtml(docs, title, meta)}><FileCode size={16} /> Printable HTML pack</button>
        <button className="btn-outline" disabled={!docs.length} onClick={async () => { for (const d of docs) await saveDocument({ projectId: ctx.project?.id ?? null, templateId: d.id, title: `${d.meta.title} — ${d.meta.eventName}`, doc: d }); toast(`${docs.length} document(s) saved`); }}><Save size={16} /> Save snapshots</button>
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="no-print space-y-6">
          <Panel title="Documents in the pack">
            <ul className="space-y-3">{DOC_TEMPLATES.map((t) => { const st = status.find((x) => x.d.id === t.id); return (
              <li key={t.id} className="rounded-lg border border-slate-200 p-3">
                <Checkbox label={t.title} hint={t.description} checked={s.selected.includes(t.id)} onChange={(v) => set({ selected: v ? [...s.selected, t.id] : s.selected.filter((x) => x !== t.id) })} />
                {st && <p className="mt-1 pl-8 text-xs text-slate">{st.input.length ? `${st.input.length} section(s) incomplete` : 'Complete'}{t.legal ? ' · template — requires review' : ''}</p>}
              </li>); })}</ul>
          </Panel>
          <DocDetailsForm ds={s.ds} onChange={(ds) => set({ ds })} />
        </div>
        <div className="space-y-4">
          {docs.length > 0 && (
            <div className="no-print"><label htmlFor="doc-view" className="label">Preview and edit</label>
              <select id="doc-view" className="input max-w-sm" value={current?.id} onChange={(e) => setView(e.target.value)}>{docs.map((d) => <option key={d.id} value={d.id}>{d.meta.title}</option>)}</select></div>
          )}
          {current ? <DocPreview doc={current} onOverride={(sid, t) => setOverride(current.id, sid, t)} /> : <p className="text-sm text-slate">Select at least one document.</p>}
        </div>
      </div>
    </div>
  );
}
