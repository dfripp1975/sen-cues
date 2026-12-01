import { CATEGORIES } from './categories';
import { ToolDef, TOOLS } from './tools';

export interface SearchHit {
  tool: ToolDef;
  score: number;
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Ranked search over tool names, descriptions, keywords and categories.
 * Available tools rank above planned ones for equal relevance.
 */
export function searchTools(query: string, opts: { includePlanned?: boolean; limit?: number } = {}): SearchHit[] {
  const q = norm(query);
  if (!q) return [];
  const terms = q.split(' ');
  const hits: SearchHit[] = [];
  for (const t of TOOLS) {
    if (!opts.includePlanned && t.status !== 'available') continue;
    const cat = CATEGORIES.find((c) => c.id === t.category)!;
    const name = norm(t.name);
    const desc = norm(t.description);
    const kw = norm(t.keywords.join(' '));
    const catText = norm(cat.name + ' ' + cat.short);
    let score = 0;
    let matchedAll = true;
    for (const term of terms) {
      let s = 0;
      if (name.split(' ').some((w) => w.startsWith(term))) s += 10;
      else if (name.includes(term)) s += 6;
      if (kw.split(' ').some((w) => w.startsWith(term))) s += 5;
      if (catText.includes(term)) s += 3;
      if (desc.includes(term)) s += 2;
      if (s === 0) matchedAll = false;
      score += s;
    }
    if (!matchedAll) continue;
    if (name === q) score += 30;
    else if (name.startsWith(q)) score += 15;
    if (t.status === 'available') score += 4;
    hits.push({ tool: t, score });
  }
  hits.sort((a, b) => b.score - a.score || a.tool.name.localeCompare(b.tool.name));
  return hits.slice(0, opts.limit ?? 50);
}
