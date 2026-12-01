/**
 * Minimal Stripe REST client using fetch (no SDK needed in Workers) and
 * webhook signature verification with Web Crypto.
 */
import { Env } from './env';
import { hmacHex, timingSafeEqual } from './crypto';

const API = 'https://api.stripe.com/v1';

export class StripeError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

function form(data: Record<string, string | number | boolean | undefined>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(data)) if (v !== undefined) p.append(k, String(v));
  return p.toString();
}

async function call<T>(env: Env, method: 'GET' | 'POST', path: string, body?: Record<string, string | number | boolean | undefined>, idempotencyKey?: string): Promise<T> {
  if (!env.STRIPE_SECRET_KEY) throw new StripeError('Stripe is not configured.', 503);
  const f = env.STRIPE_FETCH ?? fetch;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
    'Stripe-Version': '2024-06-20',
  };
  if (body) headers['Content-Type'] = 'application/x-www-form-urlencoded';
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  const res = await f(API + path, { method, headers, body: body ? form(body) : undefined });
  const data = (await res.json().catch(() => ({}))) as { error?: { message?: string } } & T;
  if (!res.ok) throw new StripeError(data.error?.message || `Stripe request failed (${res.status})`, res.status);
  return data;
}

export interface StripeCheckoutSession {
  id: string;
  object: 'checkout.session';
  url?: string | null;
  mode: string;
  status: string; // open | complete | expired
  payment_status: string; // paid | unpaid | no_payment_required
  amount_total: number | null;
  currency: string | null;
  livemode: boolean;
  payment_intent: string | null;
  customer_details?: { email?: string | null } | null;
  metadata?: Record<string, string>;
  line_items?: { data: { price: { id: string } | null; quantity: number | null }[] };
}

export function createCheckoutSession(env: Env, p: { priceId: string; plan: string; siteUrl: string; idempotencyKey: string; email?: string }) {
  return call<StripeCheckoutSession>(
    env,
    'POST',
    '/checkout/sessions',
    {
      mode: 'payment',
      'line_items[0][price]': p.priceId,
      'line_items[0][quantity]': 1,
      success_url: `${p.siteUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${p.siteUrl}/payment/cancelled`,
      'metadata[plan]': p.plan,
      'payment_intent_data[metadata][plan]': p.plan,
      customer_email: p.email,
      'invoice_creation[enabled]': true,
      'automatic_tax[enabled]': env.STRIPE_AUTOMATIC_TAX === 'true' ? true : undefined,
      billing_address_collection: env.STRIPE_AUTOMATIC_TAX === 'true' ? 'required' : undefined,
    },
    p.idempotencyKey,
  );
}

export function retrieveCheckoutSession(env: Env, id: string) {
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) throw new StripeError('Invalid checkout session id.', 400);
  return call<StripeCheckoutSession>(env, 'GET', `/checkout/sessions/${encodeURIComponent(id)}?expand[]=line_items`);
}

export interface StripeEvent {
  id: string;
  type: string;
  livemode: boolean;
  data: { object: Record<string, unknown> };
}

/**
 * Verify a Stripe-Signature header (t=timestamp,v1=hmac[,v1=...]) against
 * the raw body. Rejects stale timestamps to prevent replays.
 */
export async function verifyWebhook(rawBody: string, header: string | null, secret: string, nowSec = Math.floor(Date.now() / 1000), toleranceSec = 300): Promise<StripeEvent> {
  if (!header) throw new StripeError('Missing Stripe-Signature header.', 400);
  let t: string | null = null;
  const sigs: string[] = [];
  for (const part of header.split(',')) {
    const [k, v] = part.split('=', 2);
    if (k === 't') t = v;
    else if (k === 'v1' && v) sigs.push(v);
  }
  if (!t || !/^\d+$/.test(t) || !sigs.length) throw new StripeError('Malformed Stripe-Signature header.', 400);
  if (Math.abs(nowSec - Number(t)) > toleranceSec) throw new StripeError('Webhook timestamp outside tolerance.', 400);
  const expected = await hmacHex(secret, `${t}.${rawBody}`);
  if (!sigs.some((s) => timingSafeEqual(s, expected))) throw new StripeError('Invalid webhook signature.', 400);
  let event: StripeEvent;
  try {
    event = JSON.parse(rawBody);
  } catch {
    throw new StripeError('Invalid webhook payload.', 400);
  }
  if (!event || typeof event.id !== 'string' || typeof event.type !== 'string') throw new StripeError('Invalid webhook payload.', 400);
  return event;
}

/** Map a Stripe Price id back to our plan, using server-side env only. */
export function planForPrice(env: Env, priceId: string | undefined | null): string | null {
  if (!priceId) return null;
  const map: Record<string, string | undefined> = {
    event_pass: env.STRIPE_PRICE_EVENT_PASS,
    professional: env.STRIPE_PRICE_PROFESSIONAL,
    founding: env.STRIPE_PRICE_FOUNDING,
    lifetime: env.STRIPE_PRICE_LIFETIME,
  };
  for (const [plan, id] of Object.entries(map)) if (id && id === priceId) return plan;
  return null;
}

export function priceForPlan(env: Env, plan: string): string | undefined {
  return (
    {
      event_pass: env.STRIPE_PRICE_EVENT_PASS,
      professional: env.STRIPE_PRICE_PROFESSIONAL,
      founding: env.STRIPE_PRICE_FOUNDING,
      lifetime: env.STRIPE_PRICE_LIFETIME,
    } as Record<string, string | undefined>
  )[plan];
}
