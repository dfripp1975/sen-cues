import { useMemo } from 'react';
import { FileDown, FileCode, Save } from 'lucide-react';
import { eventManagementPlan } from '@/documents/templates';
import { applyOverrides, buildDocContext } from '@/documents/context';
import { downloadDocHtml, downloadDocPdf } from '@/documents/render';
import { defaultDocSettings } from '@/storage/migrations';
import { saveDocument } from '@/storage/repo';
import type { DocSettings } from '@/storage/types';
import { useToast } from '@/components/ui';
import { ToolProps, useToolOutput, useToolState } from '../framework';
import { DocDetailsForm, DocPreview } from './docShared';

type S = { ds: DocSettings };

export default function ManagementPlan({ ctx }: ToolProps) {
  const toast = useToast();
  const [s, set, ctl] = useToolState<S>(ctx, { ds: defaultDocSettings() }, (p) => ({ ds: p.docSettings }));
  const doc = useMemo(() => applyOverrides(eventManagementPlan(buildDocContext(ctx.project, s.ds, ctx.fmt)), s.ds.overrides['event-management-plan']), [s, ctx.project, ctx.fmt]);
  const setOverride = (sid: string, text: string | undefined) => {
    const cur = { ...(s.ds.overrides['event-management-plan'] ?? {}) };
    if (text === undefined) delete cur[sid];
    else cur[sid] = text;
    set({ ds: { ...s.ds, overrides: { ...s.ds.overrides, 'event-management-plan': cur } } });
  };
  const meta = { toolId: ctx.tool.id, projectId: ctx.project?.id ?? null };
  useToolOutput({
    saveData: () => ({}),
    reset: () => ctl.replace({ ds: ctx.project?.docSettings ?? defaultDocSettings() }),
    loadExample: () => ctl.replace({ ds: { ...defaultDocSettings(), company: 'Example Events Ltd', preparedBy: 'Jordan Lee', approvedBy: '', version: '0.3', eventManager: 'Jordan Lee', dutyManager: 'Sam Patel', firstAidProvider: 'Two qualified first aiders from the venue team', emergencyContact: 'Duty manager mobile', assemblyPoint: 'Car park B, by the main gate', nearestHospital: 'City General Hospital', accessInfo: 'Step-free entrance on the north side, accessible toilets on every floor, hearing loop in the main hall.', answers: { ...defaultDocSettings().answers, alcohol: true, speakers: true } } }),
    applyLabel: 'Save these document details and edits with the event (shared with the Document Pack)',
    applyToProject: () => ({ docSettings: s.ds }),
    report: () => null,
  });
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="no-print"><DocDetailsForm ds={s.ds} onChange={(ds) => set({ ds })} />{!ctx.project && <p className="mt-3 text-sm text-slate">Tip: choose an event project above to fill in event name, dates, venue, capacity and schedule automatically.</p>}</div>
      <div className="space-y-4">
        <div className="no-print flex flex-wrap gap-2">
          <button className="btn-dark btn-sm" onClick={() => downloadDocPdf([doc], 'Event Management Plan', meta).catch(() => toast('PDF could not be created', 'error'))}><FileDown size={15} /> Download PDF</button>
          <button className="btn-outline btn-sm" onClick={() => downloadDocHtml([doc], 'Event Management Plan', meta)}><FileCode size={15} /> Printable HTML</button>
          <button className="btn-outline btn-sm" onClick={() => saveDocument({ projectId: ctx.project?.id ?? null, templateId: doc.id, title: `${doc.meta.title} — ${doc.meta.eventName}`, doc }).then(() => toast('Saved to Saved Documents'))}><Save size={15} /> Save snapshot</button>
        </div>
        <DocPreview doc={doc} onOverride={setOverride} />
      </div>
    </div>
  );
}
