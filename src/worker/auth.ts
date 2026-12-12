import { EmailMessage } from 'cloudflare:email';
import type { Env } from './env';

const b64EncodeUtf8 = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};

function b64UrlToBytes(input: string): Uint8Array<ArrayBuffer> {
  const pad = '='.repeat((4 - (input.length % 4)) % 4);
  const b64 = (input + pad).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  const buf = new ArrayBuffer(bin.length);
  const out = new Uint8Array(buf);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hmacHex(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function adminSigningSecret(env: Env): string {
  return env.ADMIN_SECRET || env.CHAT_SIGNING_SECRET || env.TG_SECRET || 'behitek-local-admin-key';
}

export async function makeAdminCookieValue(env: Env): Promise<string> {
  return hmacHex(adminSigningSecret(env), 'behitek-admin-session-v2');
}

// Cached JWKS for Cloudflare Access RS256 verification
let cachedJwks: { domain: string; expires: number; keys: JsonWebKey[] } | null = null;

async function getAccessKeys(teamDomain: string): Promise<JsonWebKey[]> {
  const domain = teamDomain.replace(/^https?:\/\//, '').replace(/\/+$/, '');
  if (cachedJwks && cachedJwks.domain === domain && cachedJwks.expires > Date.now()) {
    return cachedJwks.keys;
  }
  const r = await fetch(`https://${domain}/cdn-cgi/access/certs`);
  if (!r.ok) return [];
  const data = await r.json<{ keys?: JsonWebKey[] }>().catch(() => ({ keys: [] }));
  const keys = data.keys || [];
  cachedJwks = { domain, expires: Date.now() + 10 * 60_000, keys };
  return keys;
}

/** Verifies Cloudflare Zero Trust Access JWT (`Cf-Access-Jwt-Assertion`) when configured. */
export async function verifyCloudflareAccess(req: Request, env: Env): Promise<boolean> {
  if (!env.CF_ACCESS_TEAM_DOMAIN || !env.CF_ACCESS_AUD) return false;
  const jwt = req.headers.get('cf-access-jwt-assertion');
  if (!jwt) return false;
  const parts = jwt.split('.');
  if (parts.length !== 3) return false;

  try {
    const header = JSON.parse(new TextDecoder().decode(b64UrlToBytes(parts[0]))) as { kid?: string; alg?: string };
    const payload = JSON.parse(new TextDecoder().decode(b64UrlToBytes(parts[1]))) as {
      aud?: string[];
      exp?: number;
      email?: string;
    };
    if (header.alg !== 'RS256') return false;
    if (!Array.isArray(payload.aud) || !payload.aud.includes(env.CF_ACCESS_AUD)) return false;
    if (!payload.exp || payload.exp * 1000 < Date.now()) return false;

    const allowedRaw = env.ADMIN_EMAILS || env.NOTIFY_EMAIL || '';
    if (allowedRaw) {
      const allowed = allowedRaw
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      const email = String(payload.email || '').toLowerCase();
      if (allowed.length && !allowed.includes(email)) return false;
    }

    const keys = await getAccessKeys(env.CF_ACCESS_TEAM_DOMAIN);
    const jwk = keys.find((k: any) => k.kid === header.kid) || keys[0];
    if (!jwk) return false;

    const cryptoKey = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const signedData = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    const signature = b64UrlToBytes(parts[2]);
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', cryptoKey, signature, signedData);
  } catch {
    return false;
  }
}

export async function isAdminAuthorized(req: Request, env: Env): Promise<boolean> {
  // 1. Local dev convenience when neither ADMIN_SECRET, NOTIFY_EMAIL, nor CF_ACCESS is configured
  if (!env.ADMIN_SECRET && !env.NOTIFY_EMAIL && !env.CF_ACCESS_TEAM_DOMAIN) return true;

  // 2. Cloudflare Zero Trust Access JWT (zero-click edge login)
  if (await verifyCloudflareAccess(req, env)) return true;

  // 3. Optional Bearer token for CLI / automation
  if (env.ADMIN_SECRET && req.headers.get('authorization') === `Bearer ${env.ADMIN_SECRET}`) return true;

  // 4. Signed 30-day HTTP-only session cookie (set via passwordless email login)
  const cookie = req.headers.get('cookie') || '';
  const m = cookie.match(/(?:^|;\s*)bh_admin=([^;]+)/);
  if (!m) return false;
  const expected = await makeAdminCookieValue(env);
  return m[1] === expected;
}

export async function sendAdminLoginEmail(env: Env, code: string, magicUrl: string): Promise<boolean> {
  if (!env.MAILER || !env.NOTIFY_EMAIL) return false;
  const from = 'chat@behitek.com';
  const subject = `behitek.com Admin Login Code: ${code}`;
  const text = [
    `Your behitek.com analytics login code is: ${code}`,
    '',
    `Or click this one-time link to sign in immediately (valid for 10 minutes):`,
    magicUrl,
    '',
    'If you did not request this login, you can safely ignore this email.',
  ].join('\r\n');

  const body = b64EncodeUtf8(text).replace(/.{76}/g, '$&\r\n');
  const raw = [
    `From: "behitek.com" <${from}>`,
    `To: <${env.NOTIFY_EMAIL}>`,
    `Subject: =?UTF-8?B?${b64EncodeUtf8(subject)}?=`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@behitek.com>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    body,
  ].join('\r\n');

  try {
    await env.MAILER.send(new EmailMessage(from, env.NOTIFY_EMAIL, raw));
    return true;
  } catch (err) {
    console.error('sendAdminLoginEmail failed', err);
    return false;
  }
}

export async function sendContactEmail(
  env: Env,
  input: { name: string; email: string; topic: string; message: string; page: string; country: string },
): Promise<boolean> {
  if (!env.MAILER || !env.NOTIFY_EMAIL) return false;
  const from = 'chat@behitek.com';
  const subject = `[behitek.com] ${input.topic}: ${input.name}`;
  const text = [
    `Name: ${input.name}`,
    `Email: ${input.email}`,
    `Topic: ${input.topic}`,
    `Page: ${input.page}`,
    input.country ? `Country: ${input.country}` : '',
    '',
    input.message,
  ]
    .filter((l, i, arr) => l !== '' || (arr[i - 1] ?? '') !== '')
    .join('\r\n');

  const body = b64EncodeUtf8(text).replace(/.{76}/g, '$&\r\n');
  const raw = [
    `From: "behitek.com" <${from}>`,
    `To: <${env.NOTIFY_EMAIL}>`,
    `Reply-To: =?UTF-8?B?${b64EncodeUtf8(input.name)}?= <${input.email}>`,
    `Subject: =?UTF-8?B?${b64EncodeUtf8(subject)}?=`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@behitek.com>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    body,
  ].join('\r\n');

  try {
    await env.MAILER.send(new EmailMessage(from, env.NOTIFY_EMAIL, raw));
    return true;
  } catch (err) {
    console.error('sendContactEmail failed', err);
    return false;
  }
}

export function maskEmail(email?: string): string {
  if (!email || !email.includes('@')) return '';
  const [user, domain] = email.split('@');
  const shown = user.length <= 2 ? user[0] || '' : user.slice(0, 2);
  return `${shown}***@${domain}`;
}
