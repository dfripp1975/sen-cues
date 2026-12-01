const enc = new TextEncoder();

export function bytesToHex(b: ArrayBuffer | Uint8Array): string {
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

export function base64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function sha256Hex(s: string): Promise<string> {
  return bytesToHex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
}

export async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return bytesToHex(await crypto.subtle.sign('HMAC', key, enc.encode(message)));
}

/** Constant-time comparison of two strings. */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function randomId(prefix: string, bytes = 12): string {
  const b = new Uint8Array(bytes);
  crypto.getRandomValues(b);
  return prefix + base64url(b);
}

// Crockford base32 without ambiguous characters (no I, L, O, U).
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** Licence key like ETB-XXXXX-XXXXX-XXXXX-XXXXX-XXXXX (125 bits of entropy). */
export function generateLicenceKey(): string {
  const b = new Uint8Array(25);
  crypto.getRandomValues(b);
  const chars = [...b].map((x) => ALPHABET[x & 31]);
  const groups: string[] = [];
  for (let i = 0; i < 25; i += 5) groups.push(chars.slice(i, i + 5).join(''));
  return 'ETB-' + groups.join('-');
}

/** Normalise user-entered keys: uppercase, strip spaces, map ambiguous characters. */
export function normaliseKey(input: string): string {
  return input
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/[O]/g, '0')
    .replace(/[IL]/g, '1')
    .replace(/[^0-9A-Z-]/g, '');
}

export async function hashLicenceKey(key: string): Promise<string> {
  return sha256Hex('etb-licence:' + normaliseKey(key));
}
