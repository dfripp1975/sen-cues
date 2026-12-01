export const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
};

export function json(data: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...SECURITY_HEADERS, ...extra },
  });
}

export function errorJson(message: string, status: number, code?: string, extra: Record<string, string> = {}): Response {
  return json({ error: message, code }, status, extra);
}

export function getCookie(req: Request, name: string): string | null {
  const header = req.headers.get('Cookie');
  if (!header) return null;
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

export function clientIp(req: Request): string {
  return req.headers.get('CF-Connecting-IP') || req.headers.get('X-Forwarded-For')?.split(',')[0].trim() || 'unknown';
}

/**
 * CSRF defence for state-changing endpoints: require a JSON body and, when
 * the browser sends an Origin header, require it to match this site.
 */
export function checkSameOrigin(req: Request): Response | null {
  const origin = req.headers.get('Origin');
  if (origin && origin !== new URL(req.url).origin) return errorJson('Cross-site request refused.', 403, 'bad_origin');
  const ct = req.headers.get('Content-Type') || '';
  if (!ct.toLowerCase().startsWith('application/json')) return errorJson('Expected JSON.', 415, 'bad_content_type');
  return null;
}

export async function readJson<T>(req: Request, maxBytes = 10_000): Promise<T | null> {
  const text = await req.text();
  if (text.length > maxBytes) return null;
  try {
    const v = JSON.parse(text);
    return typeof v === 'object' && v !== null ? (v as T) : null;
  } catch {
    return null;
  }
}
