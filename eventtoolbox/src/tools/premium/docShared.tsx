/** Shared UI for document tools: details form and an editable document preview. */
import { useState } from 'react';
import { Pencil, RotateCcw, AlertTriangle, ShieldAlert } from 'lucide-react';
import type { DocSettings } from '@/storage/types';
import type { DocAnswers } from '@/documents/templates';
import { Block, GeneratedDoc, blocksToText, docIncomplete, isPlaceholder, sectionBlocks } from '@/documents/model';
import { Checkbox, Notice, TextArea, TextField, useToast } from '@/components/ui';
import { Panel } from '../framework';

const ANSWER_LABELS: [keyof DocAnswers, string][] = [
  ['food', 'Food is served'], ['alcohol', 'Alcohol is sold or served'], ['outdoor', 'Outdoor site'], ['temporaryStructures', 'Temporary structures (marquees, staging)'],
  ['under18s', 'Children or under-18s attending'], ['vehicles', 'Vehicle movements on site'], ['liveMusic', 'Live or amplified music'], ['overnight', 'Overnight elements'],
  ['volunteers', 'Volunteers'], ['speakers', 'Speakers or performers'], ['exhibitors', 'Exhibitors'],
];

export function DocDetailsForm({ ds, onChange }: { ds: DocSettings; onChange: (d: DocSettings) => void }) {
  const toast = useToast();
  const f = (k: keyof DocSettings, label: string, opts: { type?: string; hint?: string } = {}) => (
    <TextField label={label} type={opts.type} hint={opts.hint} value={(ds[k] as string) ?? ''} onChange={(v) => onChange({ ...ds, [k]: v })} maxLength={300} />
  );
  const onLogo = (file: File) => {
    if (!/^image\/(png|jpeg)$/.test(file.type)) return toast('Use a PNG or JPEG logo.', 'error');
    if (file.size > 300_000) return toast('Logo must be under 300 KB.', 'error');
    const reader = new FileReader();
    reader.onload = () => onChange({ ...ds, logoDataUrl: String(reader.result) });
    reader.readAsDataURL(file); // processed locally — never uploaded
  };
  return (
    <div className="space-y-6">
      <Panel title="Document details"><div className="grid gap-4 sm:grid-cols-2">
        {f('company', 'Company / organiser')}{f('preparedBy', 'Prepared by')}{f('approvedBy', 'Approved by')}{f('version', 'Version')}{f('revisionDate', 'Revision date', { type: 'date' })}
        <div><label className="label" htmlFor="brand-colour">Brand colour</label><input id="brand-colour" type="color" className="h-[42px] w-full cursor-pointer rounded-lg border border-slate-300" value={/^#[0-9a-f]{6}$/i.test(ds.brandColour) ? ds.brandColour : '#0D9488'} onChange={(e) => onChange({ ...ds, brandColour: e.target.value })} /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="logo-file">Logo (optional, PNG/JPEG, processed on your device)</label>
          <div className="flex items-center gap-3"><input id="logo-file" type="file" accept="image/png,image/jpeg" className="text-sm" onChange={(e) => e.target.files?.[0] && onLogo(e.target.files[0])} />
            {ds.logoDataUrl && <><img src={ds.logoDataUrl} alt="Current logo" className="h-10 max-w-[120px] object-contain" /><button className="btn-ghost btn-sm" onClick={() => onChange({ ...ds, logoDataUrl: undefined })}>Remove</button></>}</div></div>
      </div></Panel>
      <Panel title="Key roles and safety information"><div className="grid gap-4 sm:grid-cols-2">
        {f('eventManager', 'Event manager')}{f('dutyManager', 'Duty manager on the day')}{f('firstAidProvider', 'First aid provider')}{f('emergencyContact', 'Emergency contact number')}{f('assemblyPoint', 'Assembly point')}{f('nearestHospital', 'Nearest hospital with A&E')}
        <TextArea className="sm:col-span-2" label="Accessibility information" rows={3} value={ds.accessInfo} onChange={(v) => onChange({ ...ds, accessInfo: v })} maxLength={2000} />
        <TextArea className="sm:col-span-2" label="Travel and parking information" rows={3} value={ds.travelInfo} onChange={(v) => onChange({ ...ds, travelInfo: v })} maxLength={2000} />
      </div></Panel>
      <Panel title="About your event"><p className="mb-3 text-sm text-slate">These answers add or remove sections and hazards.</p>
        <div className="grid gap-2 sm:grid-cols-2">{ANSWER_LABELS.map(([k, l]) => <Checkbox key={k} label={l} checked={ds.answers[k]} onChange={(v) => onChange({ ...ds, answers: { ...ds.answers, [k]: v } })} />)}</div>
      </Panel>
    </div>
  );
}

function BlockView({ b }: { b: Block }) {
  const hl = (t: string) => (isPlaceholder(t) ? <mark className="rounded bg-amber-100 px-1 text-amber-900">{t}</mark> : t);
  switch (b.type) {
    case 'p': return <p className="whitespace-pre-wrap">{hl(b.text)}</p>;
    case 'note': return <p className={`rounded-lg border px-3 py-2 text-sm ${b.tone === 'warning' ? 'border-amber-300 bg-amber-50' : 'border-sky-200 bg-sky-50'}`}>{b.text}</p>;
    case 'list': return <ul className="list-disc space-y-1 pl-5">{b.items.map((i, k) => <li key={k}>{hl(i)}</li>)}</ul>;
    case 'checklist': return <ul className="space-y-1">{b.items.map((i, k) => <li key={k}>☐ {i}</li>)}</ul>;
    case 'fields': return <table className="table-etb"><tbody>{b.rows.map(([k, v]) => <tr key={k}><th scope="row" className="w-1/3">{k}</th><td>{hl(v)}</td></tr>)}</tbody></table>;
    case 'table': return <div className="overflow-x-auto"><table className="table-etb"><thead><tr>{b.head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{b.rows.map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j}>{hl(c)}</td>)}</tr>)}</tbody></table></div>;
  }
}

export function DocPreview({ doc, onOverride }: { doc: GeneratedDoc; onOverride: (sectionId: string, text: string | undefined) => void }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const inc = docIncomplete(doc);
  return (
    <article className="card overflow-hidden">
      <header className="border-b-4 p-6" style={{ borderColor: doc.meta.brandColour }}>
        <div className="flex items-start justify-between gap-4">
          <div><h2 className="text-2xl font-extrabold" style={{ color: doc.meta.brandColour }}>{doc.meta.title}</h2><p className="text-slate">{doc.meta.eventName}{doc.meta.company && ` · ${doc.meta.company}`}</p></div>
          {doc.meta.logoDataUrl && <img src={doc.meta.logoDataUrl} alt="" className="h-12 max-w-[160px] object-contain" />}
        </div>
        <p className="mt-2 text-xs text-slate">Version {doc.meta.version} · Revised {doc.meta.revisionDate || '—'} · Prepared by {doc.meta.preparedBy || '—'} · Approved by {doc.meta.approvedBy || '—'}</p>
        <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">{doc.meta.disclaimer}</p>
      </header>
      {(inc.input.length > 0 || inc.review.length > 0) && (
        <div className="space-y-2 border-b border-slate-100 p-4">
          {inc.input.length > 0 && <Notice tone="warning" title={`${inc.input.length} section(s) need your input`}>{inc.input.join(', ')}</Notice>}
          {inc.review.length > 0 && <Notice tone="info" title="Requires competent review before use">{inc.review.join(', ')}</Notice>}
        </div>
      )}
      <div className="space-y-6 p-6 text-sm leading-6 text-slate-800">
        {doc.sections.map((s) => (
          <section key={s.id} aria-labelledby={`sec-${doc.id}-${s.id}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-1" style={{ borderColor: doc.meta.brandColour }}>
              <h3 id={`sec-${doc.id}-${s.id}`} className="text-base font-bold">{s.heading}
                {s.needsReview && <span className="ml-2 inline-flex items-center gap-1 align-middle text-xs font-semibold text-red-700"><ShieldAlert size={13} /> Review required</span>}
                {s.override !== undefined && <span className="ml-2 align-middle text-xs font-medium text-turquoise-ink">Edited</span>}
                {s.override === undefined && s.needsInput && <span className="ml-2 inline-flex items-center gap-1 align-middle text-xs font-semibold text-amber-800"><AlertTriangle size={13} /> Incomplete</span>}
              </h3>
              <div className="no-print flex gap-1">
                <button className="btn-ghost btn-sm" onClick={() => { setEditing(s.id); setDraft(s.override ?? blocksToText(s.blocks)); }}><Pencil size={14} /> Edit</button>
                {s.override !== undefined && <button className="btn-ghost btn-sm" onClick={() => onOverride(s.id, undefined)}><RotateCcw size={14} /> Restore generated</button>}
              </div>
            </div>
            {editing === s.id ? (
              <div className="mt-3">
                <TextArea label={`Edit “${s.heading}”`} rows={10} value={draft} onChange={setDraft} hint='Blank lines separate paragraphs. Lines starting "- " become bullet points; "[ ] " becomes a checklist.' />
                <div className="mt-2 flex gap-2"><button className="btn-dark btn-sm" onClick={() => { onOverride(s.id, draft); setEditing(null); }}>Save section</button><button className="btn-outline btn-sm" onClick={() => setEditing(null)}>Cancel</button></div>
              </div>
            ) : (
              <div className="mt-3 space-y-3">{sectionBlocks(s).map((b, k) => <BlockView key={k} b={b} />)}</div>
            )}
          </section>
        ))}
      </div>
    </article>
  );
}
