import { DurableObject } from 'cloudflare:workers';
import type { Env } from './worker/env';
import { tgSendToOwner } from './worker/telegram';
import { renderAdminHtml } from './worker/admin-ui';
import {
  isAdminAuthorized,
  makeAdminCookieValue,
  sendAdminLoginEmail,
  sendContactEmail,
  sha256Hex,
} from './worker/auth';

export { AnalyticsStore } from './worker/analytics';

/** Legacy stubs kept only so existing behitek-v2 Durable Object classes upgrade cleanly. */
export class Quota extends DurableObject<Env> {}
export class Leads extends DurableObject<Env> {}

const BOT_RE =
  /bot|crawler|spider|slurp|lighthouse|headless|facebookexternalhit|whatsapp|telegrambot|twitterbot|linkedinbot|curl|wget|python-requests/i;

const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'x-robots-tag': 'noindex',
      ...extra,
    },
  });

function clientIp(req: Request): string {
  return req.headers.get('cf-connecting-ip') || 'unknown';
}

function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true;
  try {
    const o = new URL(origin).host;
    const self = new URL(req.url).host;
    return (
      o === self ||
      o === 'behitek.com' ||
      o === 'www.behitek.com' ||
      o.startsWith('localhost:') ||
      o.endsWith('.ts.net') ||
      o.includes('.ts.net:')
    );
  } catch {
    return false;
  }
}

async function verifyTurnstile(env: Env, token: string, ip: string): Promise<boolean> {
  if (!env.TURNSTILE_SECRET) return true;
  if (!token) return false;
  const form = new FormData();
  form.append('secret', env.TURNSTILE_SECRET);
  form.append('response', token);
  if (ip !== 'unknown') form.append('remoteip', ip);
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: form,
  });
  const d = await r.json<{ success: boolean }>().catch(() => ({ success: false }));
  return Boolean(d.success);
}

// 1. Public Contact Form (/api/contact) -> owner email via MAILER + Telegram ping
const CONTACT_TOPICS = new Set(['hiring', 'consulting', 'collab', 'blog', 'other']);
const CONTACT_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function handleContact(req: Request, env: Env): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'POST required' }, 405);
  if (!sameOrigin(req)) return json({ error: 'Forbidden origin' }, 403);
  const body = await req.json<Record<string, unknown>>().catch(() => null);
  if (!body) return json({ error: 'Invalid request' }, 400);

  // Honeypot filled = bot. Pretend success so it goes away.
  if (String(body.website || '').trim()) return json({ ok: true });

  const name = String(body.name || '').trim().slice(0, 80);
  const email = String(body.email || '').trim().slice(0, 120);
  const topic = String(body.topic || '').trim();
  const message = String(body.message || '').trim().slice(0, 2000);
  const page = String(body.page || '/').slice(0, 200);

  if (!name || !CONTACT_EMAIL_RE.test(email) || !CONTACT_TOPICS.has(topic) || message.length < 2) {
    return json({ error: 'Please fill in all fields correctly.' }, 400);
  }

  const ip = clientIp(req);
  const ok = await verifyTurnstile(env, String(body.turnstile || ''), ip);
  if (!ok) return json({ error: 'Verification failed' }, 403);

  // Per-IP rate limit (5/hour) tracked by the AnalyticsStore DO
  const analytics = env.ANALYTICS.get(env.ANALYTICS.idFromName('global'));
  const rateRes = await analytics
    .fetch('https://analytics/contact/rate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ip }),
    })
    .catch(() => null);
  const rate = rateRes
    ? await rateRes.json<{ allowed: boolean }>().catch(() => ({ allowed: true }))
    : { allowed: true };
  if (!rate.allowed) return json({ error: 'rate_limited' }, 429);

  const country = String((req as any).cf?.country || '');
  const detailLines = [
    `Name: ${name}`,
    `Email: ${email}`,
    `Topic: ${topic}`,
    `Page: ${page}`,
    country ? `Country: ${country}` : '',
    '',
    message,
  ];

  const [emailed, tgRes] = await Promise.all([
    sendContactEmail(env, { name, email, topic, message, page, country }),
    tgSendToOwner(
      env,
      [
        '📬 New contact message on behitek.com',
        `Topic: ${topic} · From: ${name} <${email}>`,
        `Page: ${page}${country ? ` · ${country}` : ''}`,
        '',
        message,
      ].join('\n'),
    ).catch(() => null),
  ]);

  // Local dev with no delivery configured: accept and log instead of failing.
  if (!env.MAILER && !env.TELEGRAM_CHAT_ID) {
    console.log('[contact] (dev, not delivered)\n' + detailLines.join('\n'));
    return json({ ok: true });
  }
  if (!emailed && !tgRes?.ok) {
    return json({ error: 'Could not deliver your message. Please email hello@behitek.com directly.' }, 500);
  }
  return json({ ok: true });
}

// 2. First-Party Visitor & Click Tracking (/api/t)
async function handleTrack(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  if (req.method !== 'POST') return new Response(null, { status: 405 });
  const ua = req.headers.get('user-agent') || '';
  if (BOT_RE.test(ua)) return new Response(null, { status: 204 });

  const body = await req.json<Record<string, unknown>>().catch(() => null);
  if (!body) return new Response(null, { status: 400 });

  const str = (k: string, max: number) => String(body[k] ?? '').trim().slice(0, max);
  const vid = str('vid', 48);
  const sid = str('sid', 48);
  const type = str('type', 24);
  const path = str('path', 240);
  if (!vid || !sid || !type || !path || path.startsWith('/admin')) {
    return new Response(null, { status: 204 });
  }

  let refHost = '';
  const rawRef = str('ref', 300);
  if (rawRef) {
    try {
      const h = new URL(rawRef).hostname.replace(/^www\./, '');
      if (h && h !== 'behitek.com' && h !== new URL(req.url).hostname) refHost = h;
    } catch {
      // ignore invalid referrer
    }
  }

  const sw = Number(body.sw || 0);
  const device = sw > 0 && sw < 640 ? 'mobile' : sw >= 640 && sw < 1024 ? 'tablet' : 'desktop';
  const country = String((req as any).cf?.country || '');
  const lang = body.lang === 'vi' ? 'vi' : 'en';
  const meta = body.meta ? JSON.stringify(body.meta).slice(0, 300) : '';

  const analytics = env.ANALYTICS.get(env.ANALYTICS.idFromName('global'));
  ctx.waitUntil(
    analytics.fetch('https://analytics/track', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        vid,
        sid,
        type,
        path,
        label: str('label', 120),
        href: str('href', 240),
        ref: refHost,
        country,
        device,
        lang,
        meta,
      }),
    }),
  );

  return new Response(null, { status: 204 });
}

// 3. Passwordless Email Login (Magic Link + 6-Digit Code) & Sign Out
function adminCookieHeader(req: Request, value: string, maxAge = 2_592_000): string {
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
  return `bh_admin=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

async function handleAdminRequestCode(req: Request, env: Env): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'POST required' }, 405);
  if (!sameOrigin(req)) return json({ error: 'Forbidden origin' }, 403);

  // Turnstile gate: the endpoint is public, so only serve human-verified requests
  // (auto-passes when TURNSTILE_SECRET is unset, i.e. local dev).
  const body = await req.json<{ token?: string }>().catch(() => null);
  const humanOk = await verifyTurnstile(env, String(body?.token || ''), clientIp(req));
  if (!humanOk) {
    return json({ error: 'Verification failed. Please complete the human check and try again.' }, 403);
  }

  if (!env.NOTIFY_EMAIL && !env.TELEGRAM_CHAT_ID) {
    return json({ error: 'No owner email or Telegram configured for passwordless login.' }, 500);
  }

  // Cryptographically random 6-digit code + 256-bit magic link token
  const rand = new Uint32Array(1);
  crypto.getRandomValues(rand);
  const code = String(rand[0] % 1_000_000).padStart(6, '0');
  const tokenBytes = new Uint8Array(24);
  crypto.getRandomValues(tokenBytes);
  const token = Array.from(tokenBytes, (b) => b.toString(16).padStart(2, '0')).join('');

  const codeHash = await sha256Hex(code);
  const tokenHash = await sha256Hex(token);

  const analytics = env.ANALYTICS.get(env.ANALYTICS.idFromName('global'));
  const storeRes = await analytics.fetch('https://analytics/admin-code/create', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ codeHash, tokenHash }),
  });
  if (storeRes.status === 429) {
    const d = await storeRes.json<{ error?: string }>().catch(() => ({ error: '' }));
    return json(
      {
        error:
          d.error === 'daily_limit'
            ? 'Daily login code limit reached (10 per 24 hours). Please try again later.'
            : 'Please wait 30 seconds before requesting another code.',
      },
      429,
    );
  }

  const origin = new URL(req.url).origin;
  const magicUrl = `${origin}/api/admin/magic?token=${token}`;

  const [emailed, tgRes] = await Promise.all([
    sendAdminLoginEmail(env, code, magicUrl),
    env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID
      ? tgSendToOwner(env, `🔐 behitek.com Admin Login\nCode: ${code}\nLink (10m): ${magicUrl}`)
      : Promise.resolve(null),
  ]);

  if (!emailed && !tgRes?.ok) {
    return json({ error: 'Could not deliver login email. Check NOTIFY_EMAIL and Email Routing.' }, 500);
  }
  return json({ ok: true });
}

async function handleAdminVerifyCode(req: Request, env: Env): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'POST required' }, 405);
  if (!sameOrigin(req)) return json({ error: 'Forbidden origin' }, 403);
  const body = await req.json<{ code?: string }>().catch(() => null);
  const code = String(body?.code || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(code)) return json({ error: 'Invalid code' }, 400);

  const analytics = env.ANALYTICS.get(env.ANALYTICS.idFromName('global'));
  const res = await analytics.fetch('https://analytics/admin-code/verify', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ codeHash: await sha256Hex(code) }),
  });
  const data = await res.json<{ ok: boolean }>().catch(() => ({ ok: false }));
  if (!data.ok) return json({ error: 'Invalid or expired code' }, 403);

  const cookieVal = await makeAdminCookieValue(env);
  return json({ ok: true }, 200, { 'set-cookie': adminCookieHeader(req, cookieVal) });
}

async function handleAdminMagic(req: Request, env: Env): Promise<Response> {
  const token = new URL(req.url).searchParams.get('token') || '';
  if (!/^[a-f0-9]{32,96}$/.test(token)) return new Response('Invalid login link.', { status: 400 });

  const analytics = env.ANALYTICS.get(env.ANALYTICS.idFromName('global'));
  const res = await analytics.fetch('https://analytics/admin-code/verify', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ tokenHash: await sha256Hex(token) }),
  });
  const data = await res.json<{ ok: boolean }>().catch(() => ({ ok: false }));
  if (!data.ok) {
    return new Response('This login link has expired or was already used. Return to /admin to request a new one.', {
      status: 403,
    });
  }

  const cookieVal = await makeAdminCookieValue(env);
  return new Response(null, {
    status: 302,
    headers: {
      location: '/admin',
      'set-cookie': adminCookieHeader(req, cookieVal),
    },
  });
}

function handleAdminLogout(req: Request): Response {
  return new Response(null, {
    status: 302,
    headers: {
      location: '/admin',
      'set-cookie': adminCookieHeader(req, '', 0),
    },
  });
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);

    // Public APIs
    if (url.pathname === '/api/t') return handleTrack(req, env, ctx);
    if (url.pathname === '/api/contact') return handleContact(req, env);

    // Passwordless Admin Auth Routes
    if (url.pathname === '/api/admin/request-code') return handleAdminRequestCode(req, env);
    if (url.pathname === '/api/admin/verify-code') return handleAdminVerifyCode(req, env);
    if (url.pathname === '/api/admin/magic') return handleAdminMagic(req, env);
    if (url.pathname === '/api/admin/logout') return handleAdminLogout(req);

    // Private Admin Console & Analytics APIs
    if (url.pathname === '/admin' || url.pathname === '/admin/') {
      const authed = await isAdminAuthorized(req, env);
      const devNoSecret = !env.ADMIN_SECRET && !env.NOTIFY_EMAIL && !env.CF_ACCESS_TEAM_DOMAIN;
      return new Response(
        renderAdminHtml({
          needsLogin: !authed,
          devNoSecret,
        }),
        {
          headers: {
            'content-type': 'text/html; charset=utf-8',
            'x-robots-tag': 'noindex, nofollow',
          },
        },
      );
    }
    if (url.pathname === '/api/admin/stats') {
      if (!(await isAdminAuthorized(req, env))) return json({ error: 'unauthorized' }, 401);
      const analytics = env.ANALYTICS.get(env.ANALYTICS.idFromName('global'));
      const res = await analytics.fetch('https://analytics/stats');
      if (!res.ok) return json({ error: 'Analytics temporarily unavailable (HTTP ' + res.status + ').' }, 502);
      return res;
    }
    if (url.pathname === '/api/admin/visitor') {
      if (!(await isAdminAuthorized(req, env))) return json({ error: 'unauthorized' }, 401);
      const vid = url.searchParams.get('vid') || '';
      const analytics = env.ANALYTICS.get(env.ANALYTICS.idFromName('global'));
      const res = await analytics.fetch(`https://analytics/visitor?vid=${encodeURIComponent(vid)}`);
      if (!res.ok) return json({ error: 'Analytics temporarily unavailable (HTTP ' + res.status + ').' }, 502);
      return res;
    }

    if (url.pathname.startsWith('/api/')) return json({ error: 'Not found' }, 404);

    return env.ASSETS.fetch(req);
  },
} satisfies ExportedHandler<Env>;
