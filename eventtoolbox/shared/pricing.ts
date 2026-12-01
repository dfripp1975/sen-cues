/**
 * Central pricing configuration — the single place to change prices, plan
 * names, durations and benefits. Used by the website (display only) AND the
 * Cloudflare Functions (entitlement rules). The browser never decides what a
 * customer pays: Stripe Price IDs are resolved server-side from environment
 * variables named in `stripePriceEnv`.
 *
 * To change a price: create a new Price in Stripe, update the matching
 * STRIPE_PRICE_* environment variable, then update `amountMinor` here so the
 * website displays the same figure. See README "Updating prices".
 */
export type PlanId = 'free' | 'event_pass' | 'professional' | 'founding' | 'lifetime';
export type PaidPlanId = Exclude<PlanId, 'free'>;

export interface Plan {
  id: PlanId;
  name: string;
  amountMinor: number; // pence
  currency: 'GBP';
  billing: string;
  /** Access length in days; null = lifetime of the core product. */
  durationDays: number | null;
  summary: string;
  features: string[];
  stripePriceEnv?: string;
  highlight?: boolean;
  /** Payment terms shown before purchase. */
  terms: string;
}

export const FOUNDING_MEMBER_LIMIT = 100;

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: 'free',
    name: 'Free',
    amountMinor: 0,
    currency: 'GBP',
    billing: 'Free forever',
    durationDays: null,
    summary: 'The ten free launch calculators, no account needed.',
    features: [
      'Access to the ten designated free launch tools',
      'Basic calculators with print and CSV export',
      'No compulsory registration',
      'No payment details required',
      'Local event projects stored in your browser',
    ],
    terms: 'No payment is taken.',
  },
  event_pass: {
    id: 'event_pass',
    name: 'Event Pass',
    amountMinor: 1999,
    currency: 'GBP',
    billing: 'One-off payment · 30 days',
    durationDays: 30,
    summary: 'Premium access for a single event push.',
    features: [
      '30 days of premium access',
      'All currently available premium tools',
      'Document generation',
      'Downloadable PDF, CSV and Excel reports',
      'Project planning functionality',
    ],
    stripePriceEnv: 'STRIPE_PRICE_EVENT_PASS',
    terms: 'One-off payment. Access ends automatically after 30 days. It does not renew and you will not be charged again.',
  },
  professional: {
    id: 'professional',
    name: 'Professional',
    amountMinor: 7999,
    currency: 'GBP',
    billing: 'Per year · manual renewal',
    durationDays: 365,
    summary: 'A full year of premium tools for busy organisers.',
    features: [
      '12 months of premium access',
      'All currently available premium tools',
      'Multiple event projects',
      'Premium document templates',
      'PDF and spreadsheet exports',
      'New tools released during your membership',
    ],
    stripePriceEnv: 'STRIPE_PRICE_PROFESSIONAL',
    highlight: true,
    terms: 'One-off payment for 12 months. There is no automatic renewal: you choose whether to buy again when your access ends.',
  },
  founding: {
    id: 'founding',
    name: 'Founding Member',
    amountMinor: 4999,
    currency: 'GBP',
    billing: 'One-off · introductory offer',
    durationDays: null,
    summary: 'Introductory lifetime access for the first 100 verified purchases.',
    features: [
      'Lifetime access to the core EventToolbox utility product',
      'All currently available premium tools',
      'Future core utility releases',
      'Multiple event projects',
      'Premium downloads',
    ],
    stripePriceEnv: 'STRIPE_PRICE_FOUNDING',
    terms:
      'One-off payment. "Lifetime" means the operational lifetime of the core EventToolbox utility product, as defined in the Terms. It does not include separately priced future services with their own infrastructure costs.',
  },
  lifetime: {
    id: 'lifetime',
    name: 'Standard Lifetime',
    amountMinor: 14999,
    currency: 'GBP',
    billing: 'One-off payment',
    durationDays: null,
    summary: 'Lifetime access to the core product once the founding offer closes.',
    features: [
      'Lifetime access to the core EventToolbox utility product',
      'All currently available premium tools',
      'Future core utility releases',
      'Multiple event projects',
      'Premium downloads',
    ],
    stripePriceEnv: 'STRIPE_PRICE_LIFETIME',
    terms:
      'One-off payment. "Lifetime" means the operational lifetime of the core EventToolbox utility product, as defined in the Terms. It does not include separately priced future services with their own infrastructure costs.',
  },
};

export const PAID_PLAN_IDS: PaidPlanId[] = ['event_pass', 'professional', 'founding', 'lifetime'];

export const TAX_NOTE =
  'Prices are shown in pounds sterling. Any VAT or sales tax that applies to your purchase is calculated and shown by Stripe at checkout before you pay.';

export function isPaidPlan(id: string): id is PaidPlanId {
  return (PAID_PLAN_IDS as string[]).includes(id);
}

export function formatPlanPrice(plan: Plan): string {
  if (plan.amountMinor === 0) return '£0';
  return '£' + (plan.amountMinor / 100).toFixed(2);
}

/** Expiry timestamp (ms) for a plan purchased at `from`, or null for lifetime. */
export function planExpiry(id: PaidPlanId, from: number): number | null {
  const d = PLANS[id].durationDays;
  return d == null ? null : from + d * 24 * 60 * 60 * 1000;
}
