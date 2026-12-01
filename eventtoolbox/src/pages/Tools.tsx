import { useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Breadcrumbs, Segmented } from '@/components/ui';
import { ToolCard } from '@/components/ToolCard';
import { SearchBox } from '@/components/SearchBox';
import { CategoryIcon } from '@/components/Icon';
import { CATEGORIES, categoryBySlug, CategoryId } from '@/registry/categories';
import { TOOLS, toolsInCategory, AVAILABLE_TOOLS } from '@/registry/tools';
import { searchTools } from '@/registry/search';
import { NotFound } from './NotFound';

type Filter = 'available' | 'free' | 'premium' | 'planned' | 'all';

export function ToolsDirectory({ basePath = '/tools', inWorkspace = false }: { basePath?: string; inWorkspace?: boolean }) {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const filter = (params.get('show') as Filter) || 'available';
  const cat = params.get('category') as CategoryId | null;
  const setParam = (k: string, v: string | null) => { const n = new URLSearchParams(params); if (v) n.set(k, v); else n.delete(k); setParams(n, { replace: true }); };
  const list = useMemo(() => {
    let l = q ? searchTools(q, { includePlanned: true, limit: 200 }).map((h) => h.tool) : TOOLS;
    if (cat) l = l.filter((t) => t.category === cat);
    if (filter === 'available') l = l.filter((t) => t.status === 'available');
    if (filter === 'free') l = l.filter((t) => t.status === 'available' && t.access === 'free');
    if (filter === 'premium') l = l.filter((t) => t.status === 'available' && t.access === 'premium');
    if (filter === 'planned') l = l.filter((t) => t.status === 'planned');
    return l;
  }, [q, filter, cat]);
  return (
    <div className={inWorkspace ? '' : 'container-x py-10'}>
      {!inWorkspace && <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'All tools' }]} />}
      <h1 className="mt-4 text-3xl font-extrabold">All event tools</h1>
      <p className="mt-2 max-w-3xl text-slate-700">{AVAILABLE_TOOLS.length} tools are available now. The full roadmap has {TOOLS.length} tools; planned tools are shown separately and are not yet part of membership benefits.</p>
      <div className="mt-6 grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div>
          <label htmlFor="tool-filter" className="label">Filter tools</label>
          <input id="tool-filter" className="input" placeholder="Filter by name, keyword or category" value={q} onChange={(e) => setParam('q', e.target.value || null)} />
        </div>
        <div><label htmlFor="cat-filter" className="label">Category</label>
          <select id="cat-filter" className="input" value={cat ?? ''} onChange={(e) => setParam('category', e.target.value || null)}><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      </div>
      <div className="mt-4"><Segmented label="Show" value={filter} onChange={(v) => setParam('show', v === 'available' ? null : v)} options={[{ value: 'available', label: 'Available' }, { value: 'free', label: 'Free' }, { value: 'premium', label: 'Premium' }, { value: 'planned', label: 'Roadmap' }, { value: 'all', label: 'Everything' }]} /></div>
      <p className="mt-4 text-sm text-slate" role="status">{list.length} tool{list.length === 1 ? '' : 's'}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{list.map((t) => <ToolCard key={t.id} tool={t} basePath={basePath} />)}</div>
      {!list.length && <p className="mt-6 text-slate-700">No tools match. Try a different word, or <Link to="/contact">tell us what you need</Link>.</p>}
    </div>
  );
}

export function AllToolsPage() {
  return <ToolsDirectory />;
}

export function CategoryPage() {
  const { slug } = useParams();
  const c = categoryBySlug(slug ?? '');
  if (!c) return <NotFound />;
  const tools = toolsInCategory(c.id);
  const avail = tools.filter((t) => t.status === 'available');
  const planned = tools.filter((t) => t.status === 'planned');
  return (
    <div className="container-x py-10">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Tools', to: '/tools' }, { label: c.name }]} />
      <div className="mt-6 flex items-start gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-midnight text-turquoise"><CategoryIcon name={c.icon} size={28} /></span>
        <div><h1 className="text-3xl font-extrabold">{c.name} tools</h1><p className="mt-2 max-w-3xl text-slate-700">{c.description}</p></div>
      </div>
      <div className="mt-6 max-w-xl"><SearchBox /></div>
      <h2 className="mt-10 text-xl font-bold">Available now ({avail.length})</h2>
      {avail.length ? <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{avail.map((t) => <ToolCard key={t.id} tool={t} />)}</div> : <p className="mt-2 text-slate-700">No tools in this category are available yet. See the roadmap below, or explore <Link to="/tools">all available tools</Link>.</p>}
      <h2 className="mt-12 text-xl font-bold">On the roadmap ({planned.length})</h2>
      <p className="mt-1 text-sm text-slate">Planned tools are not yet available and are not included in current membership benefits.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{planned.map((t) => <ToolCard key={t.id} tool={t} />)}</div>
    </div>
  );
}
