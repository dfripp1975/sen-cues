import { useId, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { searchTools } from '@/registry/search';
import { categoryById } from '@/registry/categories';

/** Combobox search with instant suggestions (keyboard accessible). */
export function SearchBox({ large = false, basePath = '/tools', placeholder = 'Search for an event calculator, planner, template or tool…' }: { large?: boolean; basePath?: string; placeholder?: string }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const id = useId();
  const nav = useNavigate();
  const hits = useMemo(() => searchTools(q, { includePlanned: true, limit: 8 }), [q]);
  const go = (slug: string) => {
    setOpen(false);
    setQ('');
    nav(`${basePath}/${slug}`);
  };
  return (
    <div className="relative w-full" role="search">
      <label htmlFor={id} className="sr-only">Search tools</label>
      <Search className={`pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate ${large ? 'h-5 w-5' : 'h-4 w-4'}`} aria-hidden="true" />
      <input
        id={id}
        role="combobox"
        aria-expanded={open && q.length > 0}
        aria-controls={id + '-list'}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${id}-opt-${active}` : undefined}
        autoComplete="off"
        className={`w-full rounded-2xl border border-slate-300 bg-white text-ink shadow-card placeholder:text-slate-500 focus:border-turquoise-dark focus:outline-none focus:ring-4 focus:ring-turquoise/30 ${large ? 'py-4 pl-12 pr-4 text-base' : 'py-2.5 pl-10 pr-3 text-sm'}`}
        placeholder={placeholder}
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(-1); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(hits.length - 1, a + 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
          else if (e.key === 'Enter') {
            e.preventDefault();
            const h = hits[active >= 0 ? active : 0];
            if (h) go(h.tool.slug);
            else if (q.trim()) nav(`/tools?q=${encodeURIComponent(q.trim())}`);
          } else if (e.key === 'Escape') setOpen(false);
        }}
      />
      {open && q.trim() && (
        <ul id={id + '-list'} role="listbox" className="absolute z-30 mt-2 max-h-96 w-full overflow-auto rounded-2xl border border-slate-200 bg-white p-2 text-left shadow-lift">
          {hits.length === 0 && <li className="px-3 py-2 text-sm text-slate">No tools match “{q}”.</li>}
          {hits.map((h, i) => (
            <li key={h.tool.id} id={`${id}-opt-${i}`} role="option" aria-selected={i === active}
              className={`cursor-pointer rounded-xl px-3 py-2 ${i === active ? 'bg-lightgrey' : 'hover:bg-lightgrey'}`}
              onMouseDown={(e) => { e.preventDefault(); go(h.tool.slug); }}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-ink">{h.tool.name}</span>
                {h.tool.status === 'planned' ? <span className="badge-planned">Planned</span> : h.tool.access === 'free' ? <span className="badge-free">Free</span> : <span className="badge-premium">Premium</span>}
              </div>
              <span className="text-xs text-slate">{categoryById(h.tool.category).name} · {h.tool.description}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
