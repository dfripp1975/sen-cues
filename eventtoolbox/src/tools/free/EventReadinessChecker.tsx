import { useMemo } from 'react';
import { Answer, READINESS_ITEMS, scoreReadiness } from '@/engines/readiness';
import { ProgressBar, Stat } from '@/components/ui';
import { Panel, ToolGrid, ToolProps, useToolOutput, useToolState } from '../framework';

type S = { answers: Record<string, Answer> };
const D: S = { answers: {} };
const AREAS = [...new Set(READINESS_ITEMS.map((i) => i.area))];
const LABEL: Record<Answer, string> = { yes: 'Yes', partial: 'Partly', no: 'No', na: 'N/A' };
const STATUS = { green: ['Green — on track', 'good'], amber: ['Amber — gaps to close', 'warn'], red: ['Red — significant gaps', 'bad'], none: ['Not started', 'default'] } as const;

export default function EventReadinessChecker({ ctx }: ToolProps) {
  const { fmt } = ctx;
  const [s, set, ctl] = useToolState<S>(ctx, D);
  const r = useMemo(() => scoreReadiness(s.answers), [s]);
  const setA = (id: string, a: Answer) => set({ answers: { ...s.answers, [id]: a } });
  useToolOutput({
    saveData: () => s, reset: ctl.reset,
    loadExample: () => ctl.replace({ answers: Object.fromEntries(READINESS_ITEMS.map((i, k) => [i.id, (k % 5 === 0 ? 'partial' : k % 7 === 0 ? 'no' : 'yes') as Answer])) }),
    report: () => ({ title: 'Event Readiness Check', subtitle: ctx.project?.name, summary: [['Readiness score', fmt.pct(r.score, 0)], ['Status', STATUS[r.status][0]], ['Questions answered', `${r.answered} of ${r.total}`], ['Critical items outstanding', String(r.criticalOutstanding.length)]], tables: [{ title: 'By area', head: ['Area', 'Score', 'Outstanding'], rows: r.byArea.map((a) => [a.area, fmt.pct(a.score, 0), a.outstanding]) }, { title: 'Answers', head: ['Area', 'Item', 'Weight', 'Answer'], rows: READINESS_ITEMS.map((i) => [i.area, i.text, i.weight, s.answers[i.id] ? LABEL[s.answers[i.id]] : 'Not answered']) }], notes: ['This checklist does not replace a risk assessment or competent safety advice.'] }),
  });
  return (
    <ToolGrid
      inputs={<>{AREAS.map((area) => (
        <Panel key={area} title={area}>
          <ul className="space-y-4">
            {READINESS_ITEMS.filter((i) => i.area === area).map((i) => (
              <li key={i.id}>
                <fieldset>
                  <legend className="text-sm text-ink">{i.text} {i.weight === 'critical' && <span className="badge ml-1 bg-red-50 text-red-700 ring-1 ring-red-200">Critical</span>}</legend>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {(['yes', 'partial', 'no', 'na'] as Answer[]).map((a) => (
                      <label key={a} className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold ${s.answers[i.id] === a ? (a === 'yes' ? 'border-emerald-600 bg-emerald-600 text-white' : a === 'no' ? 'border-red-600 bg-red-600 text-white' : a === 'partial' ? 'border-amber-500 bg-amber-400 text-ink' : 'border-slate-500 bg-slate-500 text-white') : 'border-slate-300 bg-white text-ink hover:bg-lightgrey'}`}>
                        <input type="radio" name={i.id} className="sr-only" checked={s.answers[i.id] === a} onChange={() => setA(i.id, a)} />{LABEL[a]}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </li>
            ))}
          </ul>
        </Panel>
      ))}</>}
      results={
        <div className="space-y-6 lg:sticky lg:top-24">
          <div className="grid gap-3 sm:grid-cols-2">
            <Stat big label="Readiness score" value={fmt.pct(r.score, 0)} tone={STATUS[r.status][1]} sub={`${r.answered} of ${r.total} answered`} />
            <Stat big label="Status" value={STATUS[r.status][0].split(' — ')[0]} tone={STATUS[r.status][1]} sub={STATUS[r.status][0].split(' — ')[1]} />
          </div>
          <Panel title="By area"><ul className="space-y-3">{r.byArea.map((a) => <li key={a.area}><div className="mb-1 flex justify-between text-sm"><span>{a.area}</span><span className="tabular-nums text-slate">{fmt.pct(a.score, 0)}</span></div><ProgressBar value={a.score} label={`${a.area} readiness`} /></li>)}</ul></Panel>
          <Panel title={`Critical items outstanding (${r.criticalOutstanding.length})`}>
            {r.criticalOutstanding.length ? <ul className="list-disc space-y-1 pl-5 text-sm">{r.criticalOutstanding.map((i) => <li key={i.id}>{i.text}</li>)}</ul> : <p className="text-sm text-slate">None — every critical item is marked complete or not applicable.</p>}
          </Panel>
          <p className="text-xs text-slate">A high score does not mean an event is safe. Use this alongside a proper risk assessment and competent advice.</p>
        </div>
      }
    />
  );
}
