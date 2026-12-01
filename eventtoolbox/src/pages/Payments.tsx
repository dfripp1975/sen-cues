import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Copy, Download, KeyRound, ShieldCheck, Lock } from 'lucide-react';
import { PLANS, isPaidPlan, formatPlanPrice, TAX_NOTE, PaidPlanId } from '@shared/pricing';
import { Breadcrumbs, Checkbox, Notice, TextField, useToast } from '@/components/ui';
import { postJson, usePremium, Entitlement } from '@/premium/PremiumContext';
import { downloadText } from '@/lib/export/download';
import { useFormat } from '@/hooks/usePrefs';

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="container-x py-10">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: title }]} />
      <div className="mx-auto mt-6 max-w-2xl"><h1 className="text-3xl font-extrabold">{title}</h1><div className="mt-6 space-y-6">{children}</div></div>
    </div>
  );
}

export function CheckoutPage() {
  const [params] = useSearchParams();
  const planParam = params.get('plan') ?? 'professional';
  const plan: PaidPlanId = isPaidPlan(planParam) ? planParam : 'professional';
  const p = PLANS[plan];
  const { config, backendReachable, loading } = usePremium();
  const [agree, setAgree] = useState(false);
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const unavailable = !loading && (!backendReachable || !config?.paymentsConfigured);
  const go = async () => {
    setBusy(true);
    setError(null);
    const r = await postJson<{ url?: string; error?: string }>('/api/checkout', { plan, email: email || undefined });
    if (r.ok && r.data?.url && /^https:\/\/checkout\.stripe\.com\//.test(r.data.url)) {
      window.location.assign(r.data.url);
      return;
    }
    setError(r.data?.error ?? 'Checkout could not be started. Please try again shortly.');
    setBusy(false);
  };
  return (
    <Shell title="Checkout">
      {unavailable && (
        <Notice tone="warning" title={config && config.environment !== 'production' ? 'Development mode — payments not configured' : 'Payments are temporarily unavailable'}>
          {config && config.environment !== 'production'
            ? 'Stripe test keys have not been added, so checkout is disabled. No purchase can be made and no premium access is granted. See README → Stripe configuration.'
            : backendReachable ? 'Please try again later.' : 'The payment service could not be reached. If you are running the site locally with `npm run dev`, use `npm run preview` (Cloudflare Pages dev) for payment endpoints.'}
        </Notice>
      )}
      <section className="card p-6">
        <div className="flex items-start justify-between gap-4">
          <div><h2 className="text-xl font-bold">{p.name}</h2><p className="text-sm text-slate">{p.billing}</p></div>
          <p className="text-3xl font-extrabold">{formatPlanPrice(p)}</p>
        </div>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-slate-700">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
        <div className="mt-4 rounded-xl bg-lightgrey p-4 text-sm text-slate-700"><p className="font-semibold text-ink">Payment terms</p><p className="mt-1">{p.terms}</p><p className="mt-2">{TAX_NOTE}</p></div>
        {plan === 'founding' && config && !config.foundingAvailable && <Notice tone="warning">The Founding Member offer has closed. <Link to="/checkout?plan=lifetime">Choose Standard Lifetime instead</Link>.</Notice>}
        <div className="mt-6 space-y-4">
          <TextField label="Email for your receipt (optional)" type="email" value={email} onChange={setEmail} hint="Stripe will also ask for this. We use it only for your receipt and licence recovery." autoComplete="email" />
          <Checkbox label="I agree to the Terms and Conditions and understand this is a one-off payment for the access described above." checked={agree} onChange={setAgree} />
          <p className="text-xs text-slate">Read the <Link to="/legal/terms">Terms</Link>, <Link to="/legal/refunds">Refund Policy</Link> and <Link to="/legal/privacy">Privacy Policy</Link>.</p>
          {error && <Notice tone="error">{error}</Notice>}
          <button className="btn-dark w-full text-base" disabled={!agree || busy || unavailable} onClick={go}><Lock size={16} /> {busy ? 'Redirecting to secure checkout…' : `Pay ${formatPlanPrice(p)} securely with Stripe`}</button>
          <p className="flex items-center justify-center gap-2 text-xs text-slate"><ShieldCheck size={14} aria-hidden="true" /> Card details are entered on Stripe’s secure page — never on EventToolbox.</p>
        </div>
      </section>
      <p className="text-sm text-slate">Not sure? <Link to="/pricing">Compare plans</Link> or keep using the <Link to="/tools">free tools</Link>.</p>
    </Shell>
  );
}

export function KeyReveal({ licenceKey, entitlement }: { licenceKey: string; entitlement?: Entitlement }) {
  const toast = useToast();
  const fmt = useFormat();
  return (
    <section className="card border-2 border-turquoise-dark p-6">
      <h2 className="flex items-center gap-2 text-lg font-bold"><KeyRound className="text-turquoise-ink" aria-hidden="true" /> Your licence key</h2>
      <p className="mt-1 text-sm text-slate-700">This key is shown only once. Save it now — you need it to activate premium on other devices or after clearing your browser.</p>
      <p className="mt-4 break-all rounded-xl bg-midnight px-4 py-4 text-center font-mono text-lg font-bold tracking-wider text-turquoise" aria-label="Licence key">{licenceKey}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn-dark" onClick={() => navigator.clipboard?.writeText(licenceKey).then(() => toast('Licence key copied'), () => toast('Copy failed — select the key and copy it manually', 'error'))}><Copy size={16} /> Copy key</button>
        <button className="btn-outline" onClick={() => downloadText(`EventToolbox licence key\n\n${licenceKey}\n\nPlan: ${entitlement?.plan ?? ''}\nExpires: ${entitlement?.expiresAt ? fmt.date(new Date(entitlement.expiresAt)) : 'Lifetime of the core product'}\n\nKeep this file private. Activate at /activate.\n`, 'eventtoolbox-licence-key.txt', 'text/plain')}><Download size={16} /> Download as file</button>
      </div>
    </section>
  );
}

export function PaymentSuccessPage() {
  const [params] = useSearchParams();
  const sid = params.get('session_id') ?? '';
  const { setEntitlement, refresh } = usePremium();
  const [state, setState] = useState<{ kind: 'loading' | 'pending' | 'done' | 'claimed' | 'error'; key?: string; message?: string; ent?: Entitlement }>({ kind: 'loading' });
  const tries = useRef(0);
  useEffect(() => {
    if (!sid) return setState({ kind: 'error', message: 'This page needs a payment reference. If you have paid, check your email receipt and contact support.' });
    let alive = true;
    const claim = async () => {
      const r = await postJson<{ licenceKey?: string; entitlement?: Entitlement; pending?: boolean; alreadyClaimed?: boolean; message?: string; error?: string }>('/api/licence/claim', { sessionId: sid });
      if (!alive) return;
      if (r.data?.licenceKey) {
        setState({ kind: 'done', key: r.data.licenceKey, ent: r.data.entitlement });
        if (r.data.entitlement) setEntitlement(r.data.entitlement);
      } else if (r.data?.pending && tries.current++ < 20) {
        setState({ kind: 'pending', message: r.data.message });
        setTimeout(claim, 3000);
      } else if (r.data?.alreadyClaimed) {
        setState({ kind: 'claimed', message: r.data.message });
        refresh();
      } else setState({ kind: 'error', message: r.data?.error ?? 'We could not confirm this payment yet. If you have been charged, contact support with your receipt.' });
    };
    claim();
    return () => { alive = false; };
  }, [sid]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Shell title="Payment successful">
      {state.kind === 'loading' && <Notice tone="info">Confirming your payment with Stripe…</Notice>}
      {state.kind === 'pending' && <Notice tone="info" title="Payment processing">{state.message} Please keep this page open.</Notice>}
      {state.kind === 'error' && <Notice tone="error">{state.message}</Notice>}
      {state.kind === 'claimed' && <><Notice tone="info">{state.message}</Notice><Link to="/activate" className="btn-dark">Activate with my key</Link></>}
      {state.kind === 'done' && state.key && (
        <>
          <Notice tone="success" title="Thank you — premium access is active on this browser">Your payment has been verified with Stripe.</Notice>
          <KeyReveal licenceKey={state.key} entitlement={state.ent} />
          <div className="flex flex-wrap gap-3"><Link to="/app" className="btn-primary">Go to my dashboard</Link><Link to="/tools?show=premium" className="btn-outline">Explore premium tools</Link></div>
        </>
      )}
    </Shell>
  );
}

export function PaymentCancelledPage() {
  return (
    <Shell title="Payment cancelled">
      <p className="text-slate-700">No payment was taken. You can keep using the free tools, or try again whenever you’re ready.</p>
      <div className="flex flex-wrap gap-3"><Link to="/pricing" className="btn-dark">Back to pricing</Link><Link to="/tools" className="btn-outline">Use free tools</Link><Link to="/contact" className="btn-ghost">Ask a question</Link></div>
    </Shell>
  );
}

export function ActivatePage({ title = 'Activate licence' }: { title?: string }) {
  const [key, setKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { setEntitlement, isPremium, entitlement } = usePremium();
  const nav = useNavigate();
  const toast = useToast();
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await postJson<{ entitlement?: Entitlement; error?: string; code?: string }>('/api/licence/activate', { key });
    setBusy(false);
    if (r.ok && r.data?.entitlement?.premium) {
      setEntitlement(r.data.entitlement);
      toast('Premium access activated');
      nav('/app');
    } else if (r.data?.code === 'expired') nav('/membership-expired');
    else setError(r.status === 0 ? 'Could not reach the licence service. Check your connection.' : r.data?.error ?? 'Activation failed. Please try again.');
  };
  return (
    <Shell title={title}>
      {isPremium && entitlement.premium && <Notice tone="success">Premium access is already active on this browser{entitlement.keyHint ? ` (key ending ${entitlement.keyHint})` : ''}.</Notice>}
      <form onSubmit={submit} className="card space-y-4 p-6">
        <TextField label="Licence key" value={key} onChange={setKey} placeholder="ETB-XXXXX-XXXXX-XXXXX-XXXXX-XXXXX" autoComplete="off" maxLength={80} error={error ?? undefined} />
        <button className="btn-dark w-full" disabled={busy || key.trim().length < 10}>{busy ? 'Checking…' : 'Activate premium access'}</button>
        <p className="text-xs text-slate">Your key is checked securely on our server. Activation sets a secure cookie in this browser; your event projects are not sent anywhere.</p>
      </form>
    </Shell>
  );
}

export function RestorePage() {
  return (
    <div>
      <ActivatePage title="Sign in / restore access" />
      <div className="container-x pb-12"><div className="mx-auto grid max-w-2xl gap-4 sm:grid-cols-2">
        <section className="card p-5"><h2 className="font-bold">Lost your key?</h2><p className="mt-1 text-sm text-slate-700">If premium is still active in another browser, open <Link to="/app/membership">Membership</Link> there to generate a replacement key. Otherwise <Link to="/contact">contact support</Link> with your purchase email and Stripe receipt.</p></section>
        <section className="card p-5"><h2 className="font-bold">Moving your projects?</h2><p className="mt-1 text-sm text-slate-700">Licences unlock tools; projects are separate. Use <Link to="/app/backup">Import & Export</Link> to move projects between devices.</p></section>
      </div></div>
    </div>
  );
}

export function MembershipExpiredPage() {
  return (
    <Shell title="Membership expired">
      <p className="text-slate-700">Your premium access has ended. Your event projects are still saved on this device, and all free tools keep working.</p>
      <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700"><li>Export a backup of your projects at any time from Import & Export.</li><li>Buy a new Event Pass or Professional membership to unlock premium tools again.</li><li>Event Pass and Professional never renew automatically.</li></ul>
      <div className="flex flex-wrap gap-3"><Link to="/pricing" className="btn-dark">Renew premium access</Link><Link to="/app/backup" className="btn-outline">Back up my projects</Link></div>
    </Shell>
  );
}
