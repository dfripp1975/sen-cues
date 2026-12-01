import { useMemo, useState } from 'react';
import { Copy } from 'lucide-react';
import { buildCampaign, Channel, CHANNEL_LABEL, CampaignInput } from '@/engines/campaign';
import { Checkbox, Notice, NumberField, SelectField, Stat, TextField, useToast } from '@/components/ui';
import { toISODate } from '@/lib/format';
import { Panel, ToolProps, Unavailable, useCurrencySymbol, useToolOutput, useToolState } from '../framework';

type S = Omit<CampaignInput, 'budget'> & { budget: number | null };

export default function CampaignBuilder({ ctx }: ToolProps) {
  const { fmt, today } = ctx;
  const sym = useCurrencySymbol(fmt);
  const toast = useToast();
  const [filter, setFilter] = useState<string>('all');
  const D: S = { eventName: '', eventDate: '', launchDate: toISODate(today), venue: '', audience: '', keyBenefit: '', ticketUrl: '', ticketPrice: '', earlyBirdEnds: '', channels: ['email', 'instagram', 'facebook'], budget: null, tone: 'friendly', hashtag: '' };
  const [s, set, ctl] = useToolState<S>(ctx, D, (p) => ({ eventName: p.name, eventDate: p.startDate, venue: p.venueName, ticketPrice: p.ticketPrice ? fmt.money(p.ticketPrice) : '' }));
  const r = useMemo(() => (s.eventDate ? buildCampaign({ ...s, budget: s.budget ?? 0 }, (iso) => fmt.date(iso)) : null), [s, fmt]);
  const toggle = (c: Channel) => set({ channels: s.channels.includes(c) ? s.channels.filter((x) => x !== c) : [...s.channels, c] });
  const acts = r?.activities.filter((a) => filter === 'all' || a.phase === filter) ?? [];
  useToolOutput({
    saveData: () => s, reset: ctl.reset,
    loadExample: () => { const ev = new Date(today); ev.setDate(ev.getDate() + 70); const eb = new Date(today); eb.setDate(eb.getDate() + 30); ctl.replace({ ...D, eventName: 'Makers Market Live', eventDate: toISODate(ev), venue: 'The Corn Exchange', audience: 'local makers and craft lovers', keyBenefit: 'Meet 60 independent makers and join hands-on workshops', ticketUrl: 'https://example.com/tickets', ticketPrice: '£8', earlyBirdEnds: toISODate(eb), channels: ['email', 'instagram', 'facebook', 'paid_social', 'partners', 'print'], budget: 1200, tone: 'friendly', hashtag: 'MakersMarketLive' }); },
    report: () => r?.valid ? { title: 'Marketing Campaign Plan', subtitle: s.eventName, summary: [['Event date', fmt.date(s.eventDate)], ['Campaign launch', fmt.date(s.launchDate)], ['Channels', s.channels.map((c) => CHANNEL_LABEL[c]).join(', ')], ['Budget', fmt.money(s.budget)], ['Activities', String(r.activities.length)]], tables: [{ title: 'Phases', head: ['Phase', 'Start', 'End', 'Goal'], rows: r.phases.map((p) => [p.name, p.start, p.end, p.goal]) }, { title: 'Calendar', head: ['Date', 'Phase', 'Channel', 'Activity', 'Draft copy'], rows: r.activities.map((a) => [a.date, a.phase, CHANNEL_LABEL[a.channel], a.title, a.copy]) }, { title: 'Budget split', head: ['Channel', 'Share', 'Amount'], rows: r.budget.map((b) => [CHANNEL_LABEL[b.channel], fmt.pct(b.share), fmt.money(b.amount)]) }], notes: ['Copy is generated from templates; edit it to suit your brand and each platform.'] } : null,
  });
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="space-y-6">
        <Panel title="Event and dates"><div className="grid gap-4 sm:grid-cols-2">
          <TextField className="sm:col-span-2" label="Event name" value={s.eventName} onChange={(v) => set({ eventName: v })} maxLength={120} />
          <TextField label="Event date" type="date" value={s.eventDate} onChange={(v) => set({ eventDate: v })} />
          <TextField label="Campaign launch" type="date" value={s.launchDate} onChange={(v) => set({ launchDate: v })} />
          <TextField label="Early bird ends (optional)" type="date" value={s.earlyBirdEnds} onChange={(v) => set({ earlyBirdEnds: v })} />
          <TextField label="Venue" value={s.venue} onChange={(v) => set({ venue: v })} maxLength={120} />
        </div></Panel>
        <Panel title="Message"><div className="grid gap-4 sm:grid-cols-2">
          <TextField className="sm:col-span-2" label="Who is it for?" value={s.audience} onChange={(v) => set({ audience: v })} placeholder="e.g. small business owners" maxLength={120} />
          <TextField className="sm:col-span-2" label="Key benefit" value={s.keyBenefit} onChange={(v) => set({ keyBenefit: v })} placeholder="e.g. Learn practical growth tactics from 10 founders" maxLength={200} />
          <TextField label="Ticket link" type="url" value={s.ticketUrl} onChange={(v) => set({ ticketUrl: v })} maxLength={300} />
          <TextField label="Price text" value={s.ticketPrice} onChange={(v) => set({ ticketPrice: v })} placeholder="e.g. £15" maxLength={40} />
          <TextField label="Hashtag" value={s.hashtag} onChange={(v) => set({ hashtag: v.replace(/\s/g, '') })} maxLength={40} />
          <SelectField label="Tone" value={s.tone} onChange={(v) => set({ tone: v })} options={[{ value: 'professional', label: 'Professional' }, { value: 'friendly', label: 'Friendly' }, { value: 'energetic', label: 'Energetic' }]} />
        </div></Panel>
        <Panel title="Channels and budget">
          <div className="grid grid-cols-2 gap-2">{(Object.keys(CHANNEL_LABEL) as Channel[]).map((c) => <Checkbox key={c} label={CHANNEL_LABEL[c]} checked={s.channels.includes(c)} onChange={() => toggle(c)} />)}</div>
          <div className="mt-4 max-w-xs"><NumberField label="Marketing budget" prefix={sym} value={s.budget} onChange={(v) => set({ budget: v })} /></div>
        </Panel>
      </div>
      <div className="space-y-6">
        {!r ? <Unavailable>Enter your event date to build the campaign.</Unavailable> : !r.valid ? <Unavailable>{r.error}</Unavailable> : (
          <>
            <div className="grid gap-3 sm:grid-cols-3"><Stat label="Phases" value={r.phases.length} /><Stat label="Activities" value={r.activities.length} tone="brand" /><Stat label="Budget" value={fmt.money(s.budget)} /></div>
            {r.warnings.map((w) => <Notice key={w} tone="warning">{w}</Notice>)}
            <Panel title="Phases"><ol className="space-y-2 text-sm">{r.phases.map((p) => <li key={p.name} className="rounded-lg bg-lightgrey px-3 py-2"><span className="font-semibold">{p.name}</span> · {fmt.date(p.start)} – {fmt.date(p.end)}<span className="block text-slate">{p.goal}</span></li>)}</ol></Panel>
            {(s.budget ?? 0) > 0 && <Panel title="Suggested budget split"><ul className="space-y-1 text-sm">{r.budget.map((b) => <li key={b.channel} className="flex justify-between"><span>{CHANNEL_LABEL[b.channel]}</span><span className="tabular-nums">{fmt.money(b.amount)} ({fmt.pct(b.share, 0)})</span></li>)}</ul></Panel>}
            <Panel title="Campaign calendar">
              <div className="mb-3 max-w-xs"><SelectField label="Show phase" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All phases' }, ...r.phases.map((p) => ({ value: p.name, label: p.name }))]} /></div>
              <ul className="space-y-3">
                {acts.map((a, i) => (
                  <li key={i} className="rounded-xl border border-slate-200 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className="font-semibold">{a.title}</span><span className="text-slate">{fmt.date(a.date)} · {CHANNEL_LABEL[a.channel]}</span></div>
                    <p className="mt-2 whitespace-pre-wrap rounded-lg bg-lightgrey p-2 text-sm">{a.copy}</p>
                    <button className="btn-ghost btn-sm mt-1" onClick={() => navigator.clipboard?.writeText(a.copy).then(() => toast('Copied'), () => toast('Copy failed', 'error'))}><Copy size={14} /> Copy text</button>
                  </li>
                ))}
              </ul>
            </Panel>
          </>
        )}
      </div>
    </div>
  );
}
