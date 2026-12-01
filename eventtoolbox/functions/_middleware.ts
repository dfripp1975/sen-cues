/// <reference types="@cloudflare/workers-types" />
import { Env } from './_lib/env';
import { premiumAllowed } from './_lib/handlers';
import { SECURITY_HEADERS } from './_lib/http';

/**
 * Runs for /api/* and /assets/premium/* (see public/_routes.json).
 * Premium tool code is only served to browsers with a server-validated
 * licence session. Note: code delivered to a browser can always be copied
 * by that user — this guard stops casual access, not determined copying.
 */
export const onRequest: PagesFunction<Env> = async (ctx) => {
  const url = new URL(ctx.request.url);
  if (url.pathname.startsWith('/assets/premium/')) {
    if (!(await premiumAllowed(ctx.request, ctx.env))) {
      return new Response('Premium access required.', { status: 403, headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store', ...SECURITY_HEADERS } });
    }
    const res = await ctx.next();
    const out = new Response(res.body, res);
    out.headers.set('Cache-Control', 'private, no-store');
    return out;
  }
  try {
    return await ctx.next();
  } catch (e) {
    console.error('unhandled', e instanceof Error ? e.message : 'unknown');
    return new Response(JSON.stringify({ error: 'Server error' }), { status: 500, headers: { 'Content-Type': 'application/json', ...SECURITY_HEADERS } });
  }
};
