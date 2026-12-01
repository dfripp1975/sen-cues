import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { ToolDef } from '@/registry/tools';
import { categoryById } from '@/registry/categories';
import { CategoryIcon } from './Icon';

export function ToolCard({ tool, basePath = '/tools' }: { tool: ToolDef; basePath?: string }) {
  const planned = tool.status === 'planned';
  const inner = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${planned ? 'bg-lightgrey text-slate' : 'bg-midnight text-turquoise'}`}><CategoryIcon name={tool.icon} size={20} /></span>
        {planned ? <span className="badge-planned">Planned</span> : tool.access === 'free' ? <span className="badge-free">Free</span> : <span className="badge-premium">Premium</span>}
      </div>
      <h3 className={`mt-4 font-semibold ${planned ? 'text-slate-700' : 'text-ink'}`}>{tool.name}</h3>
      <p className="mt-1 flex-1 text-sm text-slate">{tool.description}</p>
      <div className="mt-4 flex items-center justify-between text-xs text-slate">
        <span>{categoryById(tool.category).short}</span>
        {!planned && <span className="inline-flex items-center gap-1 font-semibold text-turquoise-ink">Open <ArrowRight size={14} /></span>}
      </div>
    </>
  );
  if (planned) return <div className="flex h-full flex-col rounded-2xl border border-dashed border-slate-300 bg-white/60 p-5" aria-label={`${tool.name} (planned, not yet available)`}>{inner}</div>;
  return <Link to={`${basePath}/${tool.slug}`} className="card flex h-full flex-col p-5 no-underline transition hover:-translate-y-0.5 hover:shadow-lift">{inner}</Link>;
}
