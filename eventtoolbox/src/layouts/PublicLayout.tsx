import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X, ChevronDown } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { CATEGORIES } from '@/registry/categories';
import { POPULAR_TOOLS, availableInCategory } from '@/registry/tools';
import { SITE } from '@/config/site';
import { usePremium } from '@/premium/PremiumContext';
import { CategoryIcon } from '@/components/Icon';
import { LEGAL } from '@/content/legal';

function Dropdown({ label, children }: { label: string; children: (close: () => void) => React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  useEffect(() => {
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  return (
    <div className="relative" ref={ref} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <button className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:text-white" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {label} <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && <div className="absolute left-0 top-full z-40 mt-2 rounded-2xl border border-slate-200 bg-white p-3 text-ink shadow-lift">{children(() => setOpen(false))}</div>}
    </div>
  );
}

export function SiteHeader() {
  const [mobile, setMobile] = useState(false);
  const loc = useLocation();
  const { isPremium } = usePremium();
  useEffect(() => setMobile(false), [loc.pathname]);
  const link = 'rounded-lg px-3 py-2 text-sm font-medium text-slate-200 no-underline hover:text-white';
  return (
    <header data-site-header className="sticky top-0 z-40 bg-midnight/95 backdrop-blur">
      <a href="#main" className="skip-link">Skip to content</a>
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <Link to="/" className="no-underline" aria-label="EventToolbox home"><Logo dark /></Link>
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          <NavLink to="/tools" className={link}>All Tools</NavLink>
          <Dropdown label="Tool Categories">
            {() => (
              <ul className="grid w-[520px] grid-cols-2 gap-1">
                {CATEGORIES.map((c) => (
                  <li key={c.id}><Link to={`/categories/${c.slug}`} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-ink no-underline hover:bg-lightgrey">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-lightgrey text-turquoise-ink"><CategoryIcon name={c.icon} size={16} /></span>
                    <span><span className="block font-medium">{c.name}</span><span className="text-xs text-slate">{availableInCategory(c.id).length} available</span></span>
                  </Link></li>
                ))}
              </ul>
            )}
          </Dropdown>
          <NavLink to="/pricing" className={link}>Pricing</NavLink>
          <Dropdown label="Resources">
            {() => (
              <ul className="w-56 space-y-1 text-sm">
                {[['/blog', 'Blog & guides'], ['/resources', 'Event planning resources'], ['/templates', 'Free templates'], ['/help', 'Help Centre'], ['/how-it-works', 'How it works'], ['/faq', 'FAQ']].map(([to, l]) => (
                  <li key={to}><Link to={to} className="block rounded-lg px-3 py-2 text-ink no-underline hover:bg-lightgrey">{l}</Link></li>
                ))}
              </ul>
            )}
          </Dropdown>
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          {!isPremium && <Link to="/restore" className={link}>Sign In / Restore Access</Link>}
          <Link to="/app" className="btn btn-outline border-white/20 bg-transparent text-white hover:bg-white/10">My Dashboard</Link>
          {!isPremium && <Link to="/pricing" className="btn-primary">Get Premium Access</Link>}
        </div>
        <button className="btn-ghost text-white hover:bg-white/10 lg:hidden" aria-expanded={mobile} aria-controls="mobile-nav" onClick={() => setMobile((m) => !m)}>
          {mobile ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}<span className="sr-only">Menu</span>
        </button>
      </div>
      {mobile && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-white/10 bg-midnight pb-6 lg:hidden">
          <div className="container-x grid gap-1 pt-3">
            {[['/tools', 'All Tools'], ['/pricing', 'Pricing'], ['/blog', 'Blog'], ['/resources', 'Resources'], ['/templates', 'Free templates'], ['/help', 'Help Centre'], ['/restore', 'Sign In / Restore Access']].map(([to, l]) => <Link key={to} to={to} className="rounded-lg px-3 py-3 text-white no-underline hover:bg-white/10">{l}</Link>)}
            <p className="mt-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Categories</p>
            {CATEGORIES.map((c) => <Link key={c.id} to={`/categories/${c.slug}`} className="rounded-lg px-3 py-2 text-sm text-slate-200 no-underline hover:bg-white/10">{c.name}</Link>)}
            <div className="mt-4 grid grid-cols-2 gap-2"><Link to="/app" className="btn btn-outline border-white/20 bg-transparent text-white">My Dashboard</Link><Link to="/pricing" className="btn-primary">Get Premium</Link></div>
          </div>
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer data-site-footer className="bg-midnight text-slate-300">
      <div className="container-x grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-1">
          <Logo dark />
          <p className="mt-4 text-sm">{SITE.tagline}<br />{SITE.secondaryTagline}</p>
          <p className="mt-4 text-xs text-slate-400">Independent tools for event organisers. Not affiliated with any ticketing platform.</p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-white">Categories</h2>
          <ul className="mt-3 space-y-2 text-sm">{CATEGORIES.map((c) => <li key={c.id}><Link to={`/categories/${c.slug}`} className="text-slate-300 no-underline hover:text-white">{c.name}</Link></li>)}</ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-white">Popular tools</h2>
          <ul className="mt-3 space-y-2 text-sm">{POPULAR_TOOLS.map((t) => <li key={t.id}><Link to={`/tools/${t.slug}`} className="text-slate-300 no-underline hover:text-white">{t.name}</Link></li>)}</ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-white">Resources & company</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {[['/blog', 'Blog'], ['/resources', 'Event planning resources'], ['/templates', 'Free templates'], ['/help', 'Help Centre'], ['/how-it-works', 'How it works'], ['/pricing', 'Pricing'], ['/about', 'About us'], ['/faq', 'FAQ'], ['/contact', 'Contact']].map(([to, l]) => <li key={to}><Link to={to} className="text-slate-300 no-underline hover:text-white">{l}</Link></li>)}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-white">Legal</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {LEGAL.map((l) => <li key={l.slug}><Link to={`/legal/${l.slug}`} className="text-slate-300 no-underline hover:text-white">{l.title}</Link></li>)}
            <li><Link to="/accessibility" className="text-slate-300 no-underline hover:text-white">Accessibility Statement</Link></li>
          </ul>
          <p className="mt-6 text-sm">Contact: <a href={`mailto:${SITE.supportEmail}`} className="text-turquoise">{SITE.supportEmail}</a></p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-wrap justify-between gap-2 py-5 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} {SITE.companyName}. All rights reserved.</p>
          <p>Your event data is stored on your device.</p>
        </div>
      </div>
    </footer>
  );
}

export function PublicLayout() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
