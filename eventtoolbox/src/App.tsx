import { lazy, ReactNode, Suspense } from 'react';
import { Route, Routes, useParams } from 'react-router-dom';
import { PublicLayout } from '@/layouts/PublicLayout';
import { PremiumProvider } from '@/premium/PremiumContext';
import { FeedbackProvider } from '@/components/ui';
import { useRouteMeta } from '@/seo/useMeta';
import Home from '@/pages/Home';
import { AllToolsPage, CategoryPage } from '@/pages/Tools';
import { ToolPage } from '@/pages/ToolPage';
import { NotFound } from '@/pages/NotFound';
import {
  AboutPage, AccessibilityPage, BlogArticlePage, BlogPage, ContactPage, FaqPage, HelpArticlePage, HelpCentrePage, HowItWorksPage,
  LegalPageView, PricingPage, ResourcesPage, TemplatesPage,
} from '@/pages/Content';
import { ActivatePage, CheckoutPage, MembershipExpiredPage, PaymentCancelledPage, PaymentSuccessPage, RestorePage } from '@/pages/Payments';

// The workspace is client-only and code-split.
const WorkspaceLayout = lazy(() => import('@/layouts/WorkspaceLayout').then((m) => ({ default: m.WorkspaceLayout })));
const Dashboard = lazy(() => import('@/workspace/Dashboard'));
const EventWorkspace = lazy(() => import('@/workspace/EventWorkspace'));
const MyEvents = lazy(() => import('@/workspace/Events').then((m) => ({ default: m.MyEvents })));
const EventForm = lazy(() => import('@/workspace/Events').then((m) => ({ default: m.EventForm })));
const W = (name: keyof typeof import('@/workspace/Misc')) => lazy(() => import('@/workspace/Misc').then((m) => ({ default: m[name] as () => JSX.Element })));
const AppToolsPage = W('AppToolsPage');
const AppToolPage = W('AppToolPage');
const FavouritesPage = W('FavouritesPage');
const RecentPage = W('RecentPage');
const SavedDocumentsPage = W('SavedDocumentsPage');
const SavedTemplatesPage = W('SavedTemplatesPage');
const DownloadsPage = W('DownloadsPage');
const ImportExportPage = W('ImportExportPage');
const MembershipPage = W('MembershipPage');
const SettingsPage = W('SettingsPage');

function PublicTool() {
  const { slug } = useParams();
  return <ToolPage slugOrId={slug ?? ''} />;
}

function Meta() {
  useRouteMeta();
  return null;
}

const Loading = () => <div className="p-8 text-sm text-slate" role="status">Loading…</div>;

export function Providers({ children }: { children: ReactNode }) {
  return (
    <PremiumProvider>
      <FeedbackProvider>{children}</FeedbackProvider>
    </PremiumProvider>
  );
}

export function AppRoutes() {
  return (
    <>
      <Meta />
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<Home />} />
            <Route path="tools" element={<AllToolsPage />} />
            <Route path="tools/:slug" element={<PublicTool />} />
            <Route path="categories/:slug" element={<CategoryPage />} />
            <Route path="pricing" element={<PricingPage />} />
            <Route path="how-it-works" element={<HowItWorksPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="faq" element={<FaqPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="help" element={<HelpCentrePage />} />
            <Route path="help/:slug" element={<HelpArticlePage />} />
            <Route path="blog" element={<BlogPage />} />
            <Route path="blog/:slug" element={<BlogArticlePage />} />
            <Route path="resources" element={<ResourcesPage />} />
            <Route path="templates" element={<TemplatesPage />} />
            <Route path="legal/:slug" element={<LegalPageView />} />
            <Route path="accessibility" element={<AccessibilityPage />} />
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="payment/success" element={<PaymentSuccessPage />} />
            <Route path="payment/cancelled" element={<PaymentCancelledPage />} />
            <Route path="activate" element={<ActivatePage />} />
            <Route path="restore" element={<RestorePage />} />
            <Route path="membership-expired" element={<MembershipExpiredPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="app" element={<WorkspaceLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="events" element={<MyEvents />} />
            <Route path="events/new" element={<EventForm />} />
            <Route path="events/:id" element={<EventWorkspace />} />
            <Route path="events/:id/edit" element={<EventForm />} />
            <Route path="tools" element={<AppToolsPage />} />
            <Route path="tools/:slug" element={<AppToolPage />} />
            <Route path="favourites" element={<FavouritesPage />} />
            <Route path="recent" element={<RecentPage />} />
            <Route path="documents" element={<SavedDocumentsPage />} />
            <Route path="templates" element={<SavedTemplatesPage />} />
            <Route path="downloads" element={<DownloadsPage />} />
            <Route path="backup" element={<ImportExportPage />} />
            <Route path="membership" element={<MembershipPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </>
  );
}
