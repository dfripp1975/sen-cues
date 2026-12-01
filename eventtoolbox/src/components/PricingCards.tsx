import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { PLANS, PlanId, formatPlanPrice, TAX_NOTE } from '@shared/pricing';
import { usePremium } from '@/premium/PremiumContext';

export function PricingCards({ compact = false }: { compact?: boolean }) {
  const { config } = usePremium();
  const founding = config ? config.foundingAvailable : true;
  const order: PlanId[] = ['free', 'event_pass', 'professional', founding ? 'founding' : 'lifetime'];
  return (
    <div>
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {order.map((id) => {
          const p = PLANS[id];
          return (
            <div key={id} className={`relative flex flex-col rounded-2xl border p-6 ${p.highlight ? 'border-turquoise-dark bg-midnight text-white shadow-lift' : 'border-slate-200 bg-white shadow-card'}`}>
              {p.highlight && <span className="absolute -top-3 left-6 rounded-full bg-turquoise px-3 py-1 text-xs font-bold text-midnight">Most popular</span>}
              {id === 'founding' && <span className="absolute -top-3 left-6 rounded-full bg-warning px-3 py-1 text-xs font-bold text-midnight">Introductory offer</span>}
              <h3 className={`text-lg font-bold ${p.highlight ? 'text-white' : ''}`}>{p.name}</h3>
              <p className={`mt-1 text-sm ${p.highlight ? 'text-slate-300' : 'text-slate'}`}>{p.summary}</p>
              <p className="mt-5"><span className="text-4xl font-extrabold tracking-tight">{formatPlanPrice(p)}</span></p>
              <p className={`text-sm ${p.highlight ? 'text-slate-300' : 'text-slate'}`}>{p.billing}</p>
              {!compact && (
                <ul className="mt-6 flex-1 space-y-2 text-sm">
                  {p.features.map((f) => <li key={f} className="flex gap-2"><Check size={18} className={`mt-0.5 shrink-0 ${p.highlight ? 'text-turquoise' : 'text-turquoise-ink'}`} aria-hidden="true" />{f}</li>)}
                </ul>
              )}
              <div className="mt-6">
                {id === 'free' ? <Link to="/tools" className="btn-outline w-full">Use free tools</Link> : <Link to={`/checkout?plan=${id}`} className={`w-full ${p.highlight ? 'btn-primary' : 'btn-dark'}`}>Choose {p.name}</Link>}
              </div>
              {!compact && id !== 'free' && <p className={`mt-3 text-xs ${p.highlight ? 'text-slate-300' : 'text-slate'}`}>{p.terms}</p>}
            </div>
          );
        })}
      </div>
      {!compact && (
        <div className="mt-6 space-y-1 text-sm text-slate">
          <p>{TAX_NOTE}</p>
          {founding ? <p>The Founding Member offer is limited to the first 100 verified purchases. Standard Lifetime membership ({formatPlanPrice(PLANS.lifetime)}) becomes available after it closes.</p> : <p>The Founding Member offer has closed. Standard Lifetime membership is now available.</p>}
          <p>Premium access covers the premium tools available today. Planned tools on our roadmap are not included in current benefits until they are released.</p>
        </div>
      )}
    </div>
  );
}
