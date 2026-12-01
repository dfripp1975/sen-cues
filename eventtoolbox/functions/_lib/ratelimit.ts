import { Env } from './env';

/** Fixed-window rate limiter stored in D1. Returns true when allowed. */
export async function rateLimit(env: Env, key: string, limit: number, windowSec: number, now = Date.now()): Promise<boolean> {
  const windowStart = now - (now % (windowSec * 1000));
  const row = await env.DB.prepare('SELECT count, window_start FROM rate_limits WHERE key = ?').bind(key).first<{ count: number; window_start: number }>();
  if (!row || row.window_start !== windowStart) {
    await env.DB.prepare('INSERT INTO rate_limits (key, count, window_start) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = 1, window_start = excluded.window_start')
      .bind(key, windowStart)
      .run();
    return true;
  }
  if (row.count >= limit) return false;
  await env.DB.prepare('UPDATE rate_limits SET count = count + 1 WHERE key = ?').bind(key).run();
  return true;
}
