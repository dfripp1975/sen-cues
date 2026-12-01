/**
 * Endpoint handlers as plain functions of (Request, Env) so they can be
 * unit-tested without the Workers runtime. The files in functions/api/*
 * are thin adapters around these.
 */
import { PLANS, isPaidPlan } from '../../shared/pricing';
import { Env, isProduction, paymentsConfigured, sessionSecretOk } from './env';
import { checkSameOrigin, clientIp, errorJson, getCookie, json, readJson } from './http';
import { rateLimit } from './ratelimit';
import { StripeError, createCheckoutSession, retrieveCheckoutSession, verifyWebhook } from './stripe';
import {
  SESSION_COOKIE, audit, claimKey, clearSessionCookie, ensureLicenceForSession, entitlementFor, entitlementFromCookie,
  findByKey, findById, foundingAvailable, readSession, reissueKey, revokeByPaymentIntent, sessionCookie, signSession,
} from './licence';
import { randomId, timingSafeEqual } from './crypto';

function siteUrl(env: Env, req: Request): string {
  return (env.SITE_URL || new URL(req.url).origin).replace(/\/$/, '');
}

function notConfigured(env: Env): Response {
  return errorJson(
    isProduction(env)
      ? 'Payments are temporarily unavailable. Please try again later.'
      : 'Development mode: Stripe is not configured. Add test keys to .dev.vars to enable checkout.',
    503,
    'payments_not_configured',
  );
}

// ------------------------------------------------------------------- config

export async function handleConfig(_req: Request, env: Env): Promise<Response> {
  const configured = paymentsConfigured(env);
  let founding = true;
  if (env.DB) {
    try {
      founding = await foundingAvailable(env);
    } catch {
      founding = false;
    }
  }
  return json({
    paymentsConfigured: configured,
    environment: isProduction(env) ? 'production' : env.ENVIRONMENT ?? 'production',
    foundingAvailable: founding,
    devUnlockAvailable: !isProduction(env) && env.ALLOW_DEV_UNLOCK === 'true',
  });
}

// ----------------------------------------------------------------- checkout

export async function handleCheckout(req: Request, env: Env): Promise<Response> {
  const bad = checkSameOrigin(req);
  if (bad) return bad;
  if (!paymentsConfigured(env) || !sessionSecretOk(env)) return notConfigured(env);
  if (!(await rateLimit(env, `checkout:${clientIp(req)}`, 20, 900))) return errorJson('Too many attempts. Please wait a few minutes.', 429, 'rate_limited');
  const body = await readJson<{ plan?: string; email?: string }>(req);
  const plan = body?.plan ?? '';
  if (!isPaidPlan(plan)) return errorJson('Unknown plan.', 400, 'bad_plan');
  const priceEnv = PLANS[plan].stripePriceEnv!;
  const priceId = (env as unknown as Record<string, string | undefined>)[priceEnv];
  if (!priceId) return notConfigured(env);

  const founding = await foundingAvailable(env);
  if (plan === 'founding' && !founding) return errorJson('The Founding Member offer has closed. Standard Lifetime membership is available instead.', 409, 'founding_closed');
  if (plan === 'lifetime' && founding) return errorJson('Standard Lifetime membership becomes available when the Founding Member offer ends.', 409, 'lifetime_not_open');

  const email = typeof body?.email === 'string' && /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(body.email) ? body.email : undefined;
  try {
    const session = await createCheckoutSession(env, { priceId, plan, siteUrl: siteUrl(env, req), idempotencyKey: randomId('chk_'), email });
    if (!session.url) return errorJson('Could not start checkout.', 502, 'stripe_error');
    return json({ url: session.url });
  } catch (e) {
    console.error('checkout error', e instanceof Error ? e.message : 'unknown');
    return errorJson('Could not start checkout. Please try again.', 502, 'stripe_error');
  }
}

// ------------------------------------------------------------------ webhook

export async function handleWebhook(req: Request, env: Env, nowSec?: number): Promise<Response> {
  if (!paymentsConfigured(env)) return notConfigured(env);
  const raw = await req.text();
  let event;
  try {
    event = await verifyWebhook(raw, req.headers.get('Stripe-Signature'), env.STRIPE_WEBHOOK_SECRET!, nowSec);
  } catch (e) {
    return errorJson(e instanceof Error ? e.message : 'Invalid webhook', 400, 'bad_signature');
  }

  // Idempotency: record the event id first; a duplicate delivery is acknowledged without reprocessing.
  const seen = await env.DB.prepare('SELECT id FROM webhook_events WHERE id = ?').bind(event.id).first();
  if (seen) return json({ received: true, duplicate: true });

  const obj = event.data.object;
  try {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded': {
        // Re-fetch from Stripe (with line items) rather than trusting the payload alone.
        const s = await retrieveCheckoutSession(env, String(obj.id));
        const r = await ensureLicenceForSession(env, s);
        if (!r.ok && r.reason !== 'not_paid') console.warn('webhook: licence not created', r.reason);
        break;
      }
      case 'charge.refunded': {
        // Full refunds end access; partial refunds are left for manual review.
        const pi = typeof obj.payment_intent === 'string' ? obj.payment_intent : null;
        if (pi && obj.refunded === true) await revokeByPaymentIntent(env, pi, 'refunded', 'full refund');
        break;
      }
      case 'charge.dispute.created': {
        const pi = typeof obj.payment_intent === 'string' ? obj.payment_intent : null;
        if (pi) await revokeByPaymentIntent(env, pi, 'revoked', 'payment disputed');
        break;
      }
      default:
        break;
    }
  } catch (e) {
    // Do not record the event, so Stripe retries.
    console.error('webhook processing error', event.type, e instanceof Error ? e.message : 'unknown');
    return errorJson('Processing failed', 500, 'processing_failed');
  }
  await env.DB.prepare('INSERT INTO webhook_events (id, type, received_at) VALUES (?, ?, ?) ON CONFLICT(id) DO NOTHING').bind(event.id, event.type, Date.now()).run();
  return json({ received: true });
}

// -------------------------------------------------------------------- claim

/** Called by the payment success page. Verifies the session WITH STRIPE. */
export async function handleClaim(req: Request, env: Env): Promise<Response> {
  const bad = checkSameOrigin(req);
  if (bad) return bad;
  if (!paymentsConfigured(env) || !sessionSecretOk(env)) return notConfigured(env);
  if (!(await rateLimit(env, `claim:${clientIp(req)}`, 20, 900))) return errorJson('Too many attempts. Please wait a few minutes.', 429, 'rate_limited');
  const body = await readJson<{ sessionId?: string }>(req);
  const sid = body?.sessionId ?? '';
  let s;
  try {
    s = await retrieveCheckoutSession(env, sid);
  } catch (e) {
    const status = e instanceof StripeError && e.status === 400 ? 400 : 404;
    return errorJson('We could not find this purchase. If you have paid, contact support with your receipt.', status, 'session_not_found');
  }
  const r = await ensureLicenceForSession(env, s);
  if (!r.ok) {
    if (r.reason === 'not_paid') return json({ pending: true, message: 'Your payment is still processing. This page will update when it completes.' }, 202);
    return errorJson(r.message, 400, r.reason);
  }
  const key = await claimKey(env, r.licence.id);
  if (!key) {
    return json({ alreadyClaimed: true, message: 'The licence key for this purchase has already been shown. Enter your key on the Activate Licence page, or contact support to recover it.' }, 200);
  }
  const fresh = (await findById(env, r.licence.id))!;
  const cookie = await signSession(env, fresh);
  return json({ licenceKey: key, entitlement: entitlementFor(fresh) }, 200, { 'Set-Cookie': sessionCookie(cookie.value, cookie.maxAge) });
}

// ----------------------------------------------------------------- activate

export async function handleActivate(req: Request, env: Env): Promise<Response> {
  const bad = checkSameOrigin(req);
  if (bad) return bad;
  if (!env.DB || !sessionSecretOk(env)) return notConfigured(env);
  if (!(await rateLimit(env, `activate:${clientIp(req)}`, 10, 900)))
    return errorJson('Too many activation attempts. Please wait 15 minutes and try again.', 429, 'rate_limited');
  const body = await readJson<{ key?: string }>(req);
  const key = typeof body?.key === 'string' ? body.key.slice(0, 80) : '';
  if (key.replace(/[^0-9A-Za-z]/g, '').length < 20) return errorJson('Enter the full licence key, for example ETB-XXXXX-XXXXX-XXXXX-XXXXX-XXXXX.', 400, 'bad_key');
  const row = await findByKey(env, key);
  if (!row) return errorJson('That licence key was not recognised. Check it and try again.', 404, 'unknown_key');
  const ent = entitlementFor(row);
  if (!ent.premium) {
    const msg = ent.status === 'expired' ? 'This licence has expired.' : ent.status === 'refunded' ? 'This licence was refunded and is no longer active.' : 'This licence is no longer active.';
    return json({ entitlement: ent, error: msg, code: ent.status }, 403);
  }
  const cookie = await signSession(env, row);
  await audit(env, row.id, 'activated');
  return json({ entitlement: ent }, 200, { 'Set-Cookie': sessionCookie(cookie.value, cookie.maxAge) });
}

// ------------------------------------------------------------------- status

export async function handleStatus(req: Request, env: Env): Promise<Response> {
  if (!env.DB || !env.SESSION_SECRET) return json({ entitlement: entitlementFor(null), configured: false });
  const ent = await entitlementFromCookie(env, getCookie(req, SESSION_COOKIE));
  return json({ entitlement: ent, configured: true });
}

export async function handleSignOut(req: Request, _env: Env): Promise<Response> {
  const bad = checkSameOrigin(req);
  if (bad) return bad;
  return json({ ok: true }, 200, { 'Set-Cookie': clearSessionCookie() });
}

/** Signed-in customers can replace a lost/leaked key; other devices are signed out. */
export async function handleRotateKey(req: Request, env: Env): Promise<Response> {
  const bad = checkSameOrigin(req);
  if (bad) return bad;
  if (!env.DB || !sessionSecretOk(env)) return notConfigured(env);
  const s = await readSession(env, getCookie(req, SESSION_COOKIE));
  if (!s || s.dev) return errorJson('Sign in with your licence first.', 401, 'no_session');
  const row = await findById(env, s.licenceId);
  if (!row || row.session_epoch !== s.epoch || !entitlementFor(row).premium) return errorJson('Your licence is not active.', 403, 'inactive');
  if (!(await rateLimit(env, `rotate:${row.id}`, 3, 86400))) return errorJson('You can only replace your key a few times a day.', 429, 'rate_limited');
  const key = await reissueKey(env, row.id);
  const fresh = (await findById(env, row.id))!;
  const cookie = await signSession(env, fresh);
  return json({ licenceKey: key, entitlement: entitlementFor(fresh) }, 200, { 'Set-Cookie': sessionCookie(cookie.value, cookie.maxAge) });
}

// -------------------------------------------------------------------- admin

/**
 * Manual recovery and administration. Requires `Authorization: Bearer ADMIN_TOKEN`.
 * Actions: lookup {email} | reissue {licenceId} | revoke {licenceId, reason} | reinstate {licenceId}
 */
export async function handleAdmin(req: Request, env: Env): Promise<Response> {
  const auth = req.headers.get('Authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!env.ADMIN_TOKEN || env.ADMIN_TOKEN.length < 24 || !timingSafeEqual(token, env.ADMIN_TOKEN)) {
    await rateLimit(env, `admin-fail:${clientIp(req)}`, 1000, 3600).catch(() => true);
    return errorJson('Unauthorised', 401, 'unauthorised');
  }
  const body = await readJson<{ action?: string; email?: string; licenceId?: string; reason?: string }>(req);
  switch (body?.action) {
    case 'lookup': {
      const rows = await env.DB.prepare('SELECT id, plan, status, email, key_hint, created_at, expires_at, claimed_at, livemode FROM licences WHERE lower(email) = lower(?) ORDER BY created_at DESC LIMIT 20')
        .bind(String(body.email ?? ''))
        .all();
      return json({ licences: rows.results });
    }
    case 'reissue': {
      const key = await reissueKey(env, String(body.licenceId ?? ''));
      return key ? json({ licenceKey: key }) : errorJson('Licence not found', 404);
    }
    case 'revoke': {
      await env.DB.prepare("UPDATE licences SET status = 'revoked', revoked_at = ?, revoke_reason = ? WHERE id = ?").bind(Date.now(), String(body.reason ?? 'admin'), String(body.licenceId ?? '')).run();
      await audit(env, String(body.licenceId), 'revoked', String(body.reason ?? 'admin'));
      return json({ ok: true });
    }
    case 'reinstate': {
      await env.DB.prepare("UPDATE licences SET status = 'active', revoked_at = NULL, revoke_reason = NULL WHERE id = ?").bind(String(body.licenceId ?? '')).run();
      await audit(env, String(body.licenceId), 'reinstated');
      return json({ ok: true });
    }
    default:
      return errorJson('Unknown action', 400);
  }
}

// ---------------------------------------------------------------------- dev

/** Development-only premium unlock. Always 404 in production. */
export async function handleDevUnlock(req: Request, env: Env): Promise<Response> {
  const host = new URL(req.url).hostname;
  if (isProduction(env) || env.ALLOW_DEV_UNLOCK !== 'true' || !['localhost', '127.0.0.1'].includes(host)) return errorJson('Not found', 404);
  const bad = checkSameOrigin(req);
  if (bad) return bad;
  if (!sessionSecretOk(env)) return errorJson('Set SESSION_SECRET (32+ chars) in .dev.vars first.', 503);
  const cookie = await signSession(env, { id: 'dev', session_epoch: 0, expires_at: Date.now() + 7 * 864e5 }, Date.now(), true);
  return json({ ok: true, dev: true }, 200, { 'Set-Cookie': sessionCookie(cookie.value, cookie.maxAge) });
}

// ------------------------------------------------------------- asset guard

/** Used by middleware: may this request download premium tool code? */
export async function premiumAllowed(req: Request, env: Env): Promise<boolean> {
  if (!env.DB || !env.SESSION_SECRET) return false;
  const ent = await entitlementFromCookie(env, getCookie(req, SESSION_COOKIE));
  return ent.premium;
}
