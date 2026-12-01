import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, CalendarDays, Grid3x3, Star, FolderDown, Download, BadgeCheck, Settings, LifeBuoy, PanelLeftClose, PanelLeftOpen, Menu, X, Plus, Files } from 'lucide-react';
import { Logo, LogoMark } from '@/components/Logo';
import { CategoryIcon } from '@/components/Icon';
import { CATEGORIES } from '@/registry/categories';
import { SearchBox } from '@/components/SearchBox';
import { usePrefs } from '@/hooks/usePrefs';
import { savePrefs } from '@/storage/prefs';
import { usePremium } from '@/premium/PremiumContext';
import { PLANS } from '@shared/pricing';

const MAIN = [
  ['/app', 'Dashboard', LayoutDashboard, true],
  ['/app/events', 'My Events', CalendarDays, false],
  ['/app/tools', 'All Tools', Grid3x3, true],
  ['/app/favourites', 'Favourites', Star, false],
] as const;
const LOWER = [
  ['/app/documents', 'Saved Documents', Files],
  ['/app/templates', 'Saved Templates', FolderDown],
  ['/app/downloads', 'Downloads', Download],
  ['/app/backup', 'Import & Export', FolderDown],
  ['/app/membership', 'Membership', BadgeCheck],
  ['/app/settings', 'Settings', Settings],
] as const;

export function LicenceBadge() {
  const { entitlement, isPremium, devPreview, loading } = usePremium();
  if (loading) return <span className="badge bg-lightgrey text-slate">Checking…</span>;
  if (devPreview && !entitlement.premium) return <span className="badge bg-amber-100 text-amber-900">Dev preview</span>;
  if (isPremium) return <Link to="/app/membership" className="badge-premium no-underline">{entitlement.dev ? 'Dev licence' : entitlement.plan ? PLANS[entitlement.plan].name : 'Premium'}</Link>;
  if (entitlement.status === 'expired') return <Link to="/membership-expired" className="badge bg-amber-100 text-amber-900 no-underline">Expired</Link>;
  return <Link to="/pricing" className="badge-free no-underline">Free plan</Link>;
}

function Sidebar({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const loc = useLocation();
  const cls = ({ isActive }: { isActive: boolean }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium no-underline ${isActive ? 'bg-white/10 text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'} ${collapsed ? 'justify-center' : ''}`;
  const catActive = (id: string) => loc.pathname === '/app/tools' && new URLSearchParams(loc.search).get('category') === id;
  return (
    <nav data-sidebar aria-label="Workspace" className="flex h-full flex-col gap-1 overflow-y-auto p-3" onClick={onNavigate}>
      {MAIN.map(([to, l, I, end]) => <NavLink key={to} to={to} end={end} className={cls} title={collapsed ? l : undefined}><I size={18} aria-hidden="true" />{!collapsed && l}</NavLink>)}
      {!collapsed && <p className="mt-4 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Tool categories</p>}
      {CATEGORIES.map((c) => (
        <Link key={c.id} to={`/app/tools?category=${c.id}`} title={collapsed ? c.name : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm no-underline ${catActive(c.id) ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white'} ${collapsed ? 'justify-center' : ''}`}>
          <CategoryIcon name={c.icon} size={16} />{!collapsed && c.name}
        </Link>
      ))}
      <div className="my-3 border-t border-white/10" />
      {LOWER.map(([to, l, I]) => <NavLink key={to} to={to} className={cls} title={collapsed ? l : undefined}><I size={18} aria-hidden="true" />{!collapsed && l}</NavLink>)}
      <Link to="/help" className={cls({ isActive: false })} title={collapsed ? 'Help Centre' : undefined}><LifeBuoy size={18} aria-hidden="true" />{!collapsed && 'Help Centre'}</Link>
    </nav>
  );
}

export function WorkspaceLayout() {
  const prefs = usePrefs();
  const [mobile, setMobile] = useState(false);
  const loc = useLocation();
  useEffect(() => setMobile(false), [loc.pathname, loc.search]);
  const collapsed = prefs.sidebarCollapsed;
  return (
    <div className="min-h-screen bg-offwhite">
      <a href="#main" className="skip-link">Skip to content</a>
      <aside className={`fixed inset-y-0 left-0 z-30 hidden flex-col bg-midnight transition-all lg:flex ${collapsed ? 'w-[72px]' : 'w-64'}`}>
        <div className={`flex h-16 items-center border-b border-white/10 px-4 ${collapsed ? 'justify-center' : 'justify-between'}`}>
          <Link to="/" className="no-underline" aria-label="EventToolbox home">{collapsed ? <LogoMark dark /> : <Logo dark compact />}</Link>
        </div>
        <Sidebar collapsed={collapsed} />
        <button className="m-3 flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-400 hover:bg-white/5 hover:text-white" onClick={() => savePrefs({ sidebarCollapsed: !collapsed })} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          {collapsed ? <PanelLeftOpen size={18} /> : <><PanelLeftClose size={18} /> Collapse</>}
        </button>
      </aside>
      {mobile && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-midnight/60" onClick={() => setMobile(false)} aria-hidden="true" />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-midnight">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-4"><Logo dark compact /><button className="text-white" onClick={() => setMobile(false)} aria-label="Close menu"><X /></button></div>
            <Sidebar collapsed={false} />
          </aside>
        </div>
      )}
      <div className={`transition-all ${collapsed ? 'lg:pl-[72px]' : 'lg:pl-64'}`}>
        <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <button className="btn-ghost lg:hidden" onClick={() => setMobile(true)} aria-label="Open menu"><Menu /></button>
          <div className="hidden max-w-md flex-1 md:block"><SearchBox basePath="/app/tools" placeholder="Search tools…" /></div>
          <div className="ml-auto flex items-center gap-2">
            <LicenceBadge />
            <Link to="/app/events/new" className="btn-primary btn-sm"><Plus size={16} /> <span className="hidden sm:inline">Create New Event</span><span className="sm:hidden">New</span></Link>
            <Link to="/app/settings" className="btn-ghost btn-sm" aria-label="Settings"><Settings size={18} /></Link>
          </div>
        </header>
        <main id="main" className="px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
