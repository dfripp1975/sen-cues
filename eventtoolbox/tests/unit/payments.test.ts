import { describe, expect, it, beforeEach } from 'vitest';
import { createTestDb } from './d1-shim';
import type { Env } from '../../functions/_lib/env';
import {
  handleActivate, handleAdmin, handleCheckout, handleClaim, handleConfig, handleDevUnlock, handleRotateKey, handleStatus, handleWebhook, premiumAllowed,
} from '../../functions/_lib/handlers';
import { hmacHex, normaliseKey, generateLicenceKey } from '../../functions/_lib/crypto';
import { FOUNDING_MEMBER_LIMIT } from '../../shared/pricing';
import { entitlementFor, LicenceRow } from '../../functions/_lib/licence';

const ORIGIN = 'https://eventtoolbox.test';
const WHSEC = 'whsec_test_secret';

interface StripeState {
  sessions: Record<string, Record<string, unknown>>;
  created: Record<string, unknown>[];
}

function fakeStripe(state: StripeState): typeof fetch {
  return (async (url: string, init?: RequestInit) => {
    const u = new URL(url);
    if (init?.method === 'POST' && u.pathname === '/v1/checkout/sessions') {
      const body = Object.fromEntries(new URLSearchParams(String(init.body)));
      state.created.push(body);
      return new Response(JSON.stringify({ id: 'cs_test_new', url: 'https://checkout.stripe.com/c/pay/cs_test_new' }), { status: 200 });
    }
    const m = u.pathname.match(/^\/v1\/checkout\/sessions\/(.+)$/);
    if (m && state.sessions[m[1]]) return new Response(JSON.stringify(state.sessions[m[1]]), { status: 200 });
    return new Response(JSON.stringify({ error: { message: 'No such session' } }), { status: 404 });
  }) as typeof fetch;
}

function paidSession(id: string, price = 'price_pro', extra: Record<string, unknown> = {}) {
  return {
    id, object: 'checkout.session', mode: 'payment', status: 'complete', payment_status: 'paid', amount_total: 7999, currency: 'gbp', livemode: false,
    payment_intent: 'pi_' + id, customer_details: { email: 'buyer@example.com' }, metadata: { plan: 'professional' },
    line_items: { data: [{ price: { id: price }, quantity: 1 }] }, ...extra,
  };
}

let state: StripeState;
let env: Env;

beforeEach(() => {
  state = { sessions: {}, created: [] };
  env = {
    DB: createTestDb(),
    ENVIRONMENT: 'production',
    SITE_URL: ORIGIN,
    SESSION_SECRET: 'x'.repeat(40),
    STRIPE_SECRET_KEY: 'sk_test_123',
    STRIPE_WEBHOOK_SECRET: WHSEC,
    STRIPE_PRICE_EVENT_PASS: 'price_pass',
    STRIPE_PRICE_PROFESSIONAL: 'price_pro',
    STRIPE_PRICE_FOUNDING: 'price_found',
    STRIPE_PRICE_LIFETIME: 'price_life',
    ADMIN_TOKEN: 'a'.repeat(32),
    STRIPE_FETCH: fakeStripe(state),
  };
});

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(ORIGIN + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: ORIGIN, 'CF-Connecting-IP': '1.2.3.4', ...headers }, body: JSON.stringify(body) });

async function signedWebhook(event: object, t = Math.floor(Date.now() / 1000), secret = WHSEC) {
  const raw = JSON.stringify(event);
  const sig = await hmacHex(secret, `${t}.${raw}`);
  return new Request(ORIGIN + '/api/stripe-webhook', { method: 'POST', headers: { 'Stripe-Signature': `t=${t},v1=${sig}` }, body: raw });
}

const cookieFrom = (res: Response) => (res.headers.get('Set-Cookie') || '').split(';')[0];

describe('Checkout', () => {
  it('creates a session using the server-side price for the plan', async () => {
    const res = await handleCheckout(post('/api/checkout', { plan: 'professional', price: 'price_hacked', amount: 1 }), env);
    expect(res.status).toBe(200);
    expect(((await res.json()) as { url: string }).url).toContain('checkout.stripe.com');
    expect(state.created[0]['line_items[0][price]']).toBe('price_pro');
    expect(state.created[0].success_url).toBe(`${ORIGIN}/payment/success?session_id={CHECKOUT_SESSION_ID}`);
  });
  it('rejects unknown plans', async () => {
    expect((await handleCheckout(post('/api/checkout', { plan: 'free' }), env)).status).toBe(400);
  });
  it('rejects cross-site requests', async () => {
    expect((await handleCheckout(post('/api/checkout', { plan: 'professional' }, { Origin: 'https://evil.example' }), env)).status).toBe(403);
  });
  it('fails securely when Stripe is not configured', async () => {
    const res = await handleCheckout(post('/api/checkout', { plan: 'professional' }), { ...env, STRIPE_SECRET_KEY: undefined });
    expect(res.status).toBe(503);
    expect(state.created).toHaveLength(0);
  });
  it('lifetime is unavailable while the founding offer is open, then founding closes at the limit', async () => {
    expect((await handleCheckout(post('/api/checkout', { plan: 'lifetime' }), env)).status).toBe(409);
    const db = (env.DB as ReturnType<typeof createTestDb>).raw;
    const ins = db.prepare("INSERT INTO licences (id, plan, status, checkout_session_id, created_at) VALUES (?, 'founding', 'active', ?, 0)");
    for (let i = 0; i < FOUNDING_MEMBER_LIMIT; i++) ins.run('l' + i, 'cs' + i);
    expect((await handleCheckout(post('/api/checkout', { plan: 'founding' }), env)).status).toBe(409);
    expect((await handleCheckout(post('/api/checkout', { plan: 'lifetime' }), env)).status).toBe(200);
    const cfg = (await (await handleConfig(new Request(ORIGIN), env)).json()) as { foundingAvailable: boolean };
    expect(cfg.foundingAvailable).toBe(false);
  });
  it('rate limits checkout attempts', async () => {
    let last = 200;
    for (let i = 0; i < 21; i++) last = (await handleCheckout(post('/api/checkout', { plan: 'professional' }), env)).status;
    expect(last).toBe(429);
  });
});

describe('Webhooks', () => {
  it('rejects invalid signatures', async () => {
    const req = await signedWebhook({ id: 'evt_1', type: 'checkout.session.completed', data: { object: { id: 'cs_test_a' } } }, undefined, 'wrong');
    expect((await handleWebhook(req, env)).status).toBe(400);
  });
  it('rejects stale timestamps (replay)', async () => {
    const req = await signedWebhook({ id: 'evt_1', type: 'x', data: { object: {} } }, Math.floor(Date.now() / 1000) - 3600);
    expect((await handleWebhook(req, env)).status).toBe(400);
  });
  it('rejects a missing signature', async () => {
    expect((await handleWebhook(new Request(ORIGIN, { method: 'POST', body: '{}' }), env)).status).toBe(400);
  });
  it('creates exactly one licence, even for duplicate events', async () => {
    state.sessions['cs_test_a'] = paidSession('cs_test_a');
    const ev = { id: 'evt_1', type: 'checkout.session.completed', data: { object: { id: 'cs_test_a' } } };
    expect((await handleWebhook(await signedWebhook(ev), env)).status).toBe(200);
    const dup = await handleWebhook(await signedWebhook(ev), env);
    expect(((await dup.json()) as { duplicate?: boolean }).duplicate).toBe(true);
    // A different event for the same session also must not duplicate.
    await handleWebhook(await signedWebhook({ ...ev, id: 'evt_2' }), env);
    const rows = (env.DB as ReturnType<typeof createTestDb>).raw.prepare('SELECT * FROM licences').all();
    expect(rows).toHaveLength(1);
    expect(rows[0].plan).toBe('professional');
  });
  it('ignores unpaid (async pending) sessions and unknown prices', async () => {
    state.sessions['cs_test_u'] = paidSession('cs_test_u', 'price_pro', { payment_status: 'unpaid' });
    state.sessions['cs_test_x'] = paidSession('cs_test_x', 'price_unknown');
    await handleWebhook(await signedWebhook({ id: 'e1', type: 'checkout.session.completed', data: { object: { id: 'cs_test_u' } } }), env);
    await handleWebhook(await signedWebhook({ id: 'e2', type: 'checkout.session.completed', data: { object: { id: 'cs_test_x' } } }), env);
    expect((env.DB as ReturnType<typeof createTestDb>).raw.prepare('SELECT * FROM licences').all()).toHaveLength(0);
  });
  it('revokes on full refund and on dispute', async () => {
    state.sessions['cs_test_r'] = paidSession('cs_test_r');
    await handleWebhook(await signedWebhook({ id: 'e1', type: 'checkout.session.completed', data: { object: { id: 'cs_test_r' } } }), env);
    await handleWebhook(await signedWebhook({ id: 'e2', type: 'charge.refunded', data: { object: { payment_intent: 'pi_cs_test_r', refunded: false } } }), env);
    const db = (env.DB as ReturnType<typeof createTestDb>).raw;
    expect(db.prepare('SELECT status FROM licences').get()!.status).toBe('active');
    await handleWebhook(await signedWebhook({ id: 'e3', type: 'charge.refunded', data: { object: { payment_intent: 'pi_cs_test_r', refunded: true } } }), env);
    expect(db.prepare('SELECT status FROM licences').get()!.status).toBe('refunded');
  });
});

describe('Claim, activate, status', () => {
  it('never grants access from an unverified session id', async () => {
    const res = await handleClaim(post('/api/licence/claim', { sessionId: 'cs_test_doesnotexist' }), env);
    expect(res.status).toBe(404);
    expect(res.headers.get('Set-Cookie')).toBeNull();
    expect((await handleClaim(post('/api/licence/claim', { sessionId: '../../etc' }), env)).status).toBe(400);
  });
  it('shows the key once, sets a session, and status reflects it', async () => {
    state.sessions['cs_test_c'] = paidSession('cs_test_c');
    const res = await handleClaim(post('/api/licence/claim', { sessionId: 'cs_test_c' }), env);
    const body = (await res.json()) as { licenceKey: string };
    expect(body.licenceKey).toMatch(/^ETB-[0-9A-Z]{5}(-[0-9A-Z]{5}){4}$/);
    const cookie = cookieFrom(res);
    expect(cookie).toMatch(/^etb_session=/);
    const status = (await (await handleStatus(new Request(ORIGIN, { headers: { Cookie: cookie } }), env)).json()) as { entitlement: { premium: boolean; plan: string } };
    expect(status.entitlement.premium).toBe(true);
    expect(status.entitlement.plan).toBe('professional');
    // Second claim does not reveal the key again or set a cookie.
    const again = await handleClaim(post('/api/licence/claim', { sessionId: 'cs_test_c' }), env);
    expect(((await again.json()) as { alreadyClaimed?: boolean }).alreadyClaimed).toBe(true);
    expect(again.headers.get('Set-Cookie')).toBeNull();
    // Only the hash is stored.
    const row = (env.DB as ReturnType<typeof createTestDb>).raw.prepare('SELECT key_hash FROM licences').get() as { key_hash: string };
    expect(row.key_hash).not.toContain(body.licenceKey);
    // Activation on another device with the key (lower case, spaces) works.
    const act = await handleActivate(post('/api/licence/activate', { key: ' ' + body.licenceKey.toLowerCase() + ' ' }), env);
    expect(act.status).toBe(200);
    expect(await premiumAllowed(new Request(ORIGIN, { headers: { Cookie: cookieFrom(act) } }), env)).toBe(true);
  });
  it('rejects forged or tampered cookies', async () => {
    const res = await handleStatus(new Request(ORIGIN, { headers: { Cookie: 'etb_session=eyJsIjoibGljXzEiLCJlIjoxLCJ4Ijo5OTk5OTk5OTk5OTk5fQ.deadbeef' } }), env);
    expect(((await res.json()) as { entitlement: { premium: boolean } }).entitlement.premium).toBe(false);
    expect(await premiumAllowed(new Request(ORIGIN), env)).toBe(false);
  });
  it('rejects unknown keys and rate limits guessing', async () => {
    expect((await handleActivate(post('/api/licence/activate', { key: generateLicenceKey() }), env)).status).toBe(404);
    let last = 0;
    for (let i = 0; i < 10; i++) last = (await handleActivate(post('/api/licence/activate', { key: generateLicenceKey() }), env)).status;
    expect(last).toBe(429);
  });
  it('treats expired and refunded licences as not premium', () => {
    const base = { id: 'l', plan: 'event_pass', status: 'active', expires_at: Date.now() - 1, key_hint: null } as unknown as LicenceRow;
    expect(entitlementFor(base).status).toBe('expired');
    expect(entitlementFor({ ...base, expires_at: null, status: 'refunded' }).premium).toBe(false);
    expect(entitlementFor({ ...base, expires_at: Date.now() + 1000 }).premium).toBe(true);
  });
  it('an expired licence cannot be activated', async () => {
    state.sessions['cs_test_e'] = paidSession('cs_test_e', 'price_pass');
    const key = ((await (await handleClaim(post('/api/licence/claim', { sessionId: 'cs_test_e' }), env)).json()) as { licenceKey: string }).licenceKey;
    (env.DB as ReturnType<typeof createTestDb>).raw.prepare('UPDATE licences SET expires_at = 1').run();
    const res = await handleActivate(post('/api/licence/activate', { key }), env);
    expect(res.status).toBe(403);
    expect(((await res.json()) as { code: string }).code).toBe('expired');
  });
  it('rotating the key signs out other sessions', async () => {
    state.sessions['cs_test_k'] = paidSession('cs_test_k');
    const claim = await handleClaim(post('/api/licence/claim', { sessionId: 'cs_test_k' }), env);
    const oldCookie = cookieFrom(claim);
    const rot = await handleRotateKey(post('/api/licence/rotate-key', {}, { Cookie: oldCookie }), env);
    expect(rot.status).toBe(200);
    expect(await premiumAllowed(new Request(ORIGIN, { headers: { Cookie: oldCookie } }), env)).toBe(false);
    expect(await premiumAllowed(new Request(ORIGIN, { headers: { Cookie: cookieFrom(rot) } }), env)).toBe(true);
  });
});

describe('Admin and dev endpoints', () => {
  it('requires the admin token', async () => {
    expect((await handleAdmin(post('/api/admin/licences', { action: 'lookup', email: 'x' }), env)).status).toBe(401);
    const ok = await handleAdmin(post('/api/admin/licences', { action: 'lookup', email: 'x' }, { Authorization: 'Bearer ' + 'a'.repeat(32) }), env);
    expect(ok.status).toBe(200);
  });
  it('dev unlock is unavailable in production', async () => {
    const req = new Request('http://localhost/api/dev/unlock', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://localhost' }, body: '{}' });
    expect((await handleDevUnlock(req, { ...env, ALLOW_DEV_UNLOCK: 'true' })).status).toBe(404);
    const devReq = new Request('http://localhost/api/dev/unlock', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://localhost' }, body: '{}' });
    const dev = await handleDevUnlock(devReq, { ...env, ENVIRONMENT: 'development', ALLOW_DEV_UNLOCK: 'true' });
    expect(dev.status).toBe(200);
    // A dev cookie is worthless once the environment is production.
    expect(await premiumAllowed(new Request(ORIGIN, { headers: { Cookie: cookieFrom(dev) } }), env)).toBe(false);
  });
});

describe('Key normalisation', () => {
  it('maps ambiguous characters', () => {
    expect(normaliseKey('etb-abcde o l i')).toBe('ETB-ABCDE011');
  });
});
