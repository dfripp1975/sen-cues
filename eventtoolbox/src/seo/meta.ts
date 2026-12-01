/**
 * Route metadata: titles, descriptions, canonical, robots and JSON-LD.
 * Used at runtime (document head updates) AND at build time by the
 * prerender script, so every public page ships unique, indexable HTML.
 */
import { SITE } from '@/config/site';
import { CATEGORIES } from '@/registry/categories';
import { AVAILABLE_TOOLS, toolBySlug } from '@/registry/tools';
import { TOOL_CONTENT } from '@/content/toolContent';
import { ARTICLES } from '@/content/articles';
import { HELP } from '@/content/help';
import { LEGAL } from '@/content/legal';
import { FAQS } from '@/content/faq';

export interface RouteMeta {
  title: string;
  description: string;
  canonical: string;
  noindex: boolean;
  jsonLd: object[];
}

const abs = (p: string) => SITE.url.replace(/\/$/, '') + p;
const T = (t: string) => `${t} | ${SITE.name}`;

const STATIC: Record<string, [string, string]> = {
  '/': [`${SITE.name} — Online Tools for Event Organisers`, 'Calculators, planners and document generators for event organisers. Work out profit and break-even, plan budgets, build run-sheets and create event documents. Free tools, no sign-up.'],
  '/tools': ['All Event Tools', 'Browse every EventToolbox calculator, planner and document generator for event organisers, plus the tools on our roadmap.'],
  '/pricing': ['Pricing', 'Transparent one-off pricing for EventToolbox premium tools. Free tools need no account. Event Pass, Professional and lifetime options with no automatic renewal.'],
  '/how-it-works': ['How It Works', 'Choose a tool, enter your event information, then calculate, plan, save or download. Your event data stays on your device.'],
  '/about': ['About Us', 'Why EventToolbox exists: practical, affordable tools for independent event organisers that work alongside your ticketing platform.'],
  '/faq': ['Frequently Asked Questions', 'Answers about EventToolbox tools, data storage, premium access, licences, payments and refunds.'],
  '/contact': ['Contact', 'Contact EventToolbox for help with tools, licences and purchases.'],
  '/help': ['Help Centre', 'Guides to using EventToolbox: getting started, events, calculators, documents, exports, backups, licences and troubleshooting.'],
  '/blog': ['Blog', 'Practical guides for event organisers on profitability, pricing, budgets, run-sheets, timelines, attendance and evaluation.'],
  '/resources': ['Event Planning Resources', 'Event planning guides, checklists, templates and help for organisers.'],
  '/templates': ['Free Event Templates', 'Download free event planning templates: budget, run-sheet, checklist and more — in Excel, CSV and PDF.'],
  '/accessibility': ['Accessibility Statement', 'How EventToolbox approaches accessibility and how to report a barrier.'],
};

const PRIVATE: Record<string, string> = {
  '/checkout': 'Checkout',
  '/payment/success': 'Payment Successful',
  '/payment/cancelled': 'Payment Cancelled',
  '/activate': 'Activate Licence',
  '/restore': 'Sign In / Restore Access',
  '/membership-expired': 'Membership Expired',
};

const ORG = { '@context': 'https://schema.org', '@type': 'Organization', name: SITE.name, url: SITE.url, logo: abs('/brand/eventtoolbox-icon.svg') };

function crumbs(items: [string, string][]): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(path) })),
  };
}

function faqLd(faqs: { q: string; a: string }[]): object {
  return { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
}

export function metaFor(pathname: string): RouteMeta {
  const path = pathname.replace(/\/+$/, '') || '/';
  const base = { canonical: abs(path === '/' ? '/' : path), noindex: false, jsonLd: [] as object[] };

  if (STATIC[path]) {
    const [t, d] = STATIC[path];
    const jsonLd: object[] = path === '/' ? [ORG, { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url: SITE.url }, faqLd(FAQS.slice(0, 12))] : path === '/faq' ? [faqLd(FAQS)] : [];
    if (path !== '/') jsonLd.push(crumbs([['Home', '/'], [t, path]]));
    return { ...base, title: path === '/' ? t : T(t), description: d, jsonLd };
  }
  if (PRIVATE[path]) return { ...base, title: T(PRIVATE[path]), description: `${PRIVATE[path]} — ${SITE.name}.`, noindex: true };
  if (path === '/app' || path.startsWith('/app/')) return { ...base, title: T('My Dashboard'), description: 'Your EventToolbox workspace.', noindex: true };

  let m = path.match(/^\/tools\/([^/]+)$/);
  if (m) {
    const tool = toolBySlug(m[1]);
    if (tool && tool.status === 'available') {
      const c = TOOL_CONTENT[tool.id];
      const cat = CATEGORIES.find((x) => x.id === tool.category)!;
      return {
        ...base,
        title: T(`${tool.name}${tool.access === 'free' ? ' — Free' : ''}`),
        description: c?.metaDescription ?? tool.description,
        jsonLd: [
          { '@context': 'https://schema.org', '@type': 'WebApplication', name: tool.name, url: abs(path), applicationCategory: 'BusinessApplication', operatingSystem: 'Any (web browser)', description: tool.description, ...(tool.access === 'free' ? { offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' } } : {}) },
          crumbs([['Home', '/'], ['Tools', '/tools'], [cat.name, `/categories/${cat.slug}`], [tool.name, path]]),
          ...(c?.faqs.length ? [faqLd(c.faqs)] : []),
        ],
      };
    }
    // Planned or unknown tools are not indexed.
    return { ...base, title: T(tool ? `${tool.name} (planned)` : 'Tool not found'), description: tool?.description ?? 'Tool not found.', noindex: true };
  }
  m = path.match(/^\/categories\/([^/]+)$/);
  if (m) {
    const cat = CATEGORIES.find((c) => c.slug === m![1]);
    if (cat) return { ...base, title: T(`${cat.name} Tools`), description: cat.description, jsonLd: [crumbs([['Home', '/'], ['Tools', '/tools'], [cat.name, path]])] };
  }
  m = path.match(/^\/blog\/([^/]+)$/);
  if (m) {
    const a = ARTICLES.find((x) => x.slug === m![1]);
    if (a)
      return {
        ...base,
        title: T(a.title),
        description: a.description,
        jsonLd: [{ '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.description, publisher: ORG }, crumbs([['Home', '/'], ['Blog', '/blog'], [a.title, path]])],
      };
  }
  m = path.match(/^\/help\/([^/]+)$/);
  if (m) {
    const a = HELP.find((x) => x.slug === m![1]);
    if (a) return { ...base, title: T(`${a.title} — Help`), description: a.description, jsonLd: [crumbs([['Home', '/'], ['Help Centre', '/help'], [a.title, path]])] };
  }
  m = path.match(/^\/legal\/([^/]+)$/);
  if (m) {
    const l = LEGAL.find((x) => x.slug === m![1]);
    if (l) return { ...base, title: T(l.title), description: l.description };
  }
  return { ...base, title: T('Page not found'), description: 'This page could not be found.', noindex: true };
}

/** Every public, indexable route — used for prerendering and the sitemap. */
export function publicRoutes(): string[] {
  return [
    ...Object.keys(STATIC),
    ...AVAILABLE_TOOLS.map((t) => `/tools/${t.slug}`),
    ...CATEGORIES.map((c) => `/categories/${c.slug}`),
    ...ARTICLES.map((a) => `/blog/${a.slug}`),
    ...HELP.map((h) => `/help/${h.slug}`),
    ...LEGAL.map((l) => `/legal/${l.slug}`),
  ];
}

/** Non-indexed routes that still get static HTML (correct titles, noindex). */
export function privateStaticRoutes(): string[] {
  return Object.keys(PRIVATE);
}

export function headTags(m: RouteMeta): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const ld = m.jsonLd.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('');
  return [
    `<meta name="description" content="${esc(m.description)}">`,
    `<link rel="canonical" href="${esc(m.canonical)}">`,
    m.noindex ? '<meta name="robots" content="noindex, nofollow">' : '<meta name="robots" content="index, follow">',
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${SITE.name}">`,
    `<meta property="og:title" content="${esc(m.title)}">`,
    `<meta property="og:description" content="${esc(m.description)}">`,
    `<meta property="og:url" content="${esc(m.canonical)}">`,
    `<meta property="og:image" content="${esc(SITE.url.replace(/\/$/, '') + '/og-image.png')}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(m.title)}">`,
    `<meta name="twitter:description" content="${esc(m.description)}">`,
    ld,
  ].join('\n    ');
}
