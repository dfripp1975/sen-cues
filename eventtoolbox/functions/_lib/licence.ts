/**
 * Licence domain logic: creation from verified Stripe sessions, key issue,
 * activation, signed session cookies, refunds and revocation.
 */
import { FOUNDING_MEMBER_LIMIT, PaidPlanId, isPaidPlan, planExpiry } from '../../shared/pricing';
import { Env } from './env';
import { generateLicenceKey, hashLicenceKey, hmacHex, randomId, timingSafeEqual } from './crypto';
import { StripeCheckoutSession, planForPrice } from './stripe';

export interface LicenceRow {
  id: string;
  plan: PaidPlanId;
  status: 'active' | 'revoked' | 'refunded';
  email: string | null;
  key_hash: string | null;
  key_hint: string | null;
  session_epoch: number;
  checkout_session_id: string;
  payment_intent_id: string | null;
  amount_total: number | null;
  currency: string | null;
  livemode: number;
  created_at: number;
  expires_at: number | null;
  claimed_at: number | null;
  revoked_at: number | null;
  revoke_reason: string | null;
}

export interface Entitlement {
  premium: boolean;
  plan: PaidPlanId | null;
  status: 'active' | 'expired' | 'revoked' | 'refunded' | 'none';
  expiresAt: number | null;
  keyHint: string | null;
  dev?: boolean;
}

export const SESSION_COOKIE = 'etb_session';
const MAX_SESSION_SECONDS = 180 * 24 * 3600;

export async function audit(env: Env, licenceId: string, action: string, detail?: string) {
  await env.DB.prepare('INSERT INTO licence_events (licence_id, action, at, detail) VALUES (?, ?, ?, ?)').bind(licenceId, action, Date.now(), detail ?? null).run();
}

export function entitlementFor(row: LicenceRow | null, now = Date.now()): Entitlement {
  if (!row) return { premium: false, plan: null, status: 'none', expiresAt: null, keyHint: null };
  if (row.status !== 'active') return { premium: false, plan: row.plan, status: row.status, expiresAt: row.expires_at, keyHint: row.key_hint };
  if (row.expires_at !== null && row.expires_at <= now) return { premium: false, plan: row.plan, status: 'expired', expiresAt: row.expires_at, keyHint: row.key_hint };
  return { premium: true, plan: row.plan, status: 'active', expiresAt: row.expires_at, keyHint: row.key_hint };
}

export async function countFounding(env: Env): Promise<number> {
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM licences WHERE plan = 'founding' AND status != 'refunded'").bind().first<{ n: number }>();
  return r?.n ?? 0;
}

export async function foundingAvailable(env: Env): Promise<boolean> {
  return (await countFounding(env)) < FOUNDING_MEMBER_LIMIT;
}

export type EnsureResult =
  | { ok: true; licence: LicenceRow; created: boolean }
  | { ok: false; reason: 'not_paid' | 'unknown_price' | 'wrong_mode'; message: string };

/**
 * Create (once) a licence for a Stripe Checkout Session that has been
 * retrieved FROM STRIPE with line_items expanded. The plan is derived from
 * the Price id via server-side configuration, never from client input.
 * Safe to call repeatedly — the UNIQUE checkout_session_id prevents
 * duplicates even under concurrent webhook + claim calls.
 */
export async function ensureLicenceForSession(env: Env, s: StripeCheckoutSession, now = Date.now()): Promise<EnsureResult> {
  if (s.mode !== 'payment') return { ok: false, reason: 'wrong_mode', message: 'Unsupported checkout mode.' };
  if (s.payment_status !== 'paid' && s.payment_status !== 'no_payment_required')
    return { ok: false, reason: 'not_paid', message: 'Payment has not been completed yet.' };
  const priceId = s.line_items?.data?.[0]?.price?.id;
  const plan = planForPrice(env, priceId);
  if (!plan || !isPaidPlan(plan)) return { ok: false, reason: 'unknown_price', message: 'This purchase does not match a current EventToolbox plan.' };

  const existing = await env.DB.prepare('SELECT * FROM licences WHERE checkout_session_id = ?').bind(s.id).first<LicenceRow>();
  if (existing) return { ok: true, licence: existing, created: false };

  const id = randomId('lic_');
  await env.DB.prepare(
    `INSERT INTO licences (id, plan, status, email, checkout_session_id, payment_intent_id, amount_total, currency, livemode, created_at, expires_at)
     VALUES (?, ?, 'active', ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(checkout_session_id) DO NOTHING`,
  )
    .bind(id, plan, s.customer_details?.email ?? null, s.id, s.payment_intent, s.amount_total, s.currency, s.livemode ? 1 : 0, now, planExpiry(plan, now))
    .run();
  const row = await env.DB.prepare('SELECT * FROM licences WHERE checkout_session_id = ?').bind(s.id).first<LicenceRow>();
  if (!row) throw new Error('Licence insert failed');
  const created = row.id === id;
  if (created) await audit(env, row.id, 'created', plan);
  return { ok: true, licence: row, created };
}

/**
 * Issue a licence key for a licence that has never been claimed. Returns
 * the plaintext key exactly once; only its hash is stored. A conditional
 * UPDATE makes this safe against double submission.
 */
export async function claimKey(env: Env, licenceId: string, now = Date.now()): Promise<string | null> {
  const key = generateLicenceKey();
  const res = await env.DB.prepare('UPDATE licences SET key_hash = ?, key_hint = ?, claimed_at = ? WHERE id = ? AND claimed_at IS NULL')
    .bind(await hashLicenceKey(key), key.slice(-4), now, licenceId)
    .run();
  if (!res.meta?.changes) return null;
  await audit(env, licenceId, 'key_issued');
  return key;
}

/** Admin recovery: replace the key and sign out all existing sessions. */
export async function reissueKey(env: Env, licenceId: string, now = Date.now()): Promise<string | null> {
  const key = generateLicenceKey();
  const res = await env.DB.prepare('UPDATE licences SET key_hash = ?, key_hint = ?, claimed_at = ?, session_epoch = session_epoch + 1 WHERE id = ?')
    .bind(await hashLicenceKey(key), key.slice(-4), now, licenceId)
    .run();
  if (!res.meta?.changes) return null;
  await audit(env, licenceId, 'key_reissued');
  return key;
}

export async function findByKey(env: Env, key: string): Promise<LicenceRow | null> {
  return env.DB.prepare('SELECT * FROM licences WHERE key_hash = ?').bind(await hashLicenceKey(key)).first<LicenceRow>();
}

export async function findById(env: Env, id: string): Promise<LicenceRow | null> {
  return env.DB.prepare('SELECT * FROM licences WHERE id = ?').bind(id).first<LicenceRow>();
}

export async function revokeByPaymentIntent(env: Env, paymentIntent: string, status: 'refunded' | 'revoked', reason: string, now = Date.now()): Promise<number> {
  const rows = await env.DB.prepare('SELECT id FROM licences WHERE payment_intent_id = ?').bind(paymentIntent).all<{ id: string }>();
  for (const r of rows.results) {
    await env.DB.prepare("UPDATE licences SET status = ?, revoked_at = ?, revoke_reason = ? WHERE id = ? AND status = 'active'").bind(status, now, reason, r.id).run();
    await audit(env, r.id, status, reason);
  }
  return rows.results.length;
}

// ------------------------------------------------------------ session cookie

/** Cookie value: base64url(JSON payload) + "." + HMAC. */
export async function signSession(env: Env, licence: Pick<LicenceRow, 'id' | 'session_epoch' | 'expires_at'>, now = Date.now(), dev = false): Promise<{ value: string; maxAge: number }> {
  const maxMs = Math.min(MAX_SESSION_SECONDS * 1000, licence.expires_at ? licence.expires_at - now : Infinity);
  const exp = now + Math.max(0, maxMs);
  const payload = btoa(JSON.stringify({ l: licence.id, e: licence.session_epoch, x: exp, d: dev ? 1 : 0 })).replace(/=+$/, '');
  const sig = await hmacHex(env.SESSION_SECRET!, payload);
  return { value: `${payload}.${sig}`, maxAge: Math.floor(Math.max(0, maxMs) / 1000) };
}

export async function readSession(env: Env, cookie: string | null, now = Date.now()): Promise<{ licenceId: string; epoch: number; dev: boolean } | null> {
  if (!cookie || !env.SESSION_SECRET) return null;
  const [payload, sig] = cookie.split('.');
  if (!payload || !sig) return null;
  const expected = await hmacHex(env.SESSION_SECRET, payload);
  if (!timingSafeEqual(sig, expected)) return null;
  try {
    const p = JSON.parse(atob(payload)) as { l: string; e: number; x: number; d?: number };
    if (typeof p.l !== 'string' || typeof p.x !== 'number' || p.x <= now) return null;
    return { licenceId: p.l, epoch: p.e, dev: p.d === 1 };
  } catch {
    return null;
  }
}

export function sessionCookie(value: string, maxAge: number): string {
  return `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

/** Resolve the current entitlement from the request's session cookie. */
export async function entitlementFromCookie(env: Env, cookie: string | null, now = Date.now()): Promise<Entitlement> {
  const s = await readSession(env, cookie, now);
  if (!s) return entitlementFor(null);
  if (s.dev) {
    // Dev sessions only exist outside production; re-check in case env changed.
    if ((env.ENVIRONMENT ?? 'production') === 'production') return entitlementFor(null);
    return { premium: true, plan: 'professional', status: 'active', expiresAt: null, keyHint: 'DEV', dev: true };
  }
  const row = await findById(env, s.licenceId);
  if (!row || row.session_epoch !== s.epoch) return entitlementFor(null);
  return entitlementFor(row, now);
}
