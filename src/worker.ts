import { DurableObject } from 'cloudflare:workers';
import type { Env } from './worker/env';
import { TAG_RE, tg, tgSendToOwner } from './worker/telegram';
import { renderAdminHtml } from './worker/admin-ui';
import {
  hmacHex,
  isAdminAuthorized,
  makeAdminCookieValue,
  maskEmail,
  sendAdminLoginEmail,
  sendContactEmail,
  sha256Hex,
} from './worker/auth';
import { getLlmDailyLimit, isLlmConfigured, testLocalLlm } from './worker/llm';

export { ChatRoom } from './worker/chat-room';
export { AnalyticsStore } from './worker/analytics';

/** Legacy stubs kept only so existing behitek-v2 Durable Object classes upgrade cleanly. */
export class Quota extends DurableObject<Env> {}
export class Leads extends DurableObject<Env> {}

const CID_RE = /^[A-Za-z0-9_-]{12,48}$/;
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

function signingSecret(env: Env): string {
  return env.CHAT_SIGNING_SECRET || env.TG_SECRET || env.TURNSTILE_SECRET || 'behitek-local-dev-signing-key';
}

async function signChatCid(env: Env, cid: string): Promise<string> {
  const dayBucket = Math.floor(Date.now() / 86_400_000);
  const mac = await hmacHex(signingSecret(env), `chat:${cid}:${dayBucket}`);
  return `${dayBucket}.${mac.slice(0, 32)}`;
}

async function verifyChatSig(env: Env, cid: string, sig: string): Promise<boolean> {
  const [bucketStr, mac] = sig.split('.');
  const bucket = Number(bucketStr);
  const nowBucket = Math.floor(Date.now() / 86_400_000);
  if (!mac || !Number.isFinite(bucket) || Math.abs(nowBucket - bucket) > 1) return false;
  const expected = (await hmacHex(signingSecret(env), `chat:${cid}:${bucket}`)).slice(0, 32);
  return mac === expected;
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

// 1. Live Chat Turnstile Verification -> signed session token
async function handleChatVerify(req: Request, env: Env): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'POST required' }, 405);
  if (!sameOrigin(req)) return json({ error: 'Forbidden origin' }, 403);
  const body = await req.json<{ cid?: string; token?: string }>().catch(() => null);
  const cid = String(body?.cid || '').trim();
  if (!CID_RE.test(cid)) return json({ error: 'Invalid session id' }, 400);

  const ok = await verifyTurnstile(env, String(body?.token || ''), clientIp(req));
  if (!ok) return json({ error: 'Turnstile verification failed' }, 403);

  const sig = await signChatCid(env, cid);
  return json({ ok: true, sig });
}

// 2. Live Chat WebSocket Upgrade
async function handleChatWs(req: Request, env: Env): Promise<Response> {
  if (req.headers.get('upgrade') !== 'websocket') return json({ error: 'WebSocket expected' }, 426);
  if (!sameOrigin(req)) return json({ error: 'Forbidden origin' }, 403);

  const url = new URL(req.url);
  const cid = url.searchParams.get('cid') || '';
  const sig = url.searchParams.get('sig') || '';
  if (!CID_RE.test(cid)) return json({ error: 'Invalid chat id' }, 400);
  if (!(await verifyChatSig(env, cid, sig))) return json({ error: 'Turnstile verification required' }, 403);

  const stub = env.CHAT.get(env.CHAT.idFromName(cid));
  const headers = new Headers(req.headers);
  headers.set('x-chat-id', cid);
  const country = String((req as any).cf?.country || '');
  if (country) headers.set('x-visitor-country', country);

  const lang = url.searchParams.get('lang') === 'vi' ? 'vi' : 'en';
  const vid = url.searchParams.get('vid') || '';
  return stub.fetch(
    new Request(`https://chat/ws?lang=${lang}&vid=${encodeURIComponent(vid)}`, { headers }),
  );
}

// 3. Telegram Webhook (supports BOTH Forum Topics and direct Reply to #c<cid>)
interface TgUpdate {
  message?: {
    chat: { id: number };
    message_thread_id?: number;
    text?: string;
    reply_to_message?: { text?: string };
    from?: { is_bot?: boolean };
  };
}

async function handleTelegramHook(req: Request, env: Env): Promise<Response> {
  if (!env.TG_SECRET || req.headers.get('x-telegram-bot-api-secret-token') !== env.TG_SECRET) {
    return new Response('forbidden', { status: 403 });
  }
  const update = await req.json<TgUpdate>().catch(() => null);
  const m = update?.message;
  if (!m?.text || m.from?.is_bot) return new Response('ok');

  const chatId = String(m.chat.id);
  const threadId = m.message_thread_id;
  const reply = (text: string) =>
    tg(env, 'sendMessage', {
      chat_id: chatId,
      text,
      ...(threadId ? { message_thread_id: threadId } : {}),
    });

  if (/^\/(start|id)\b/.test(m.text)) {
    await reply(`Chat ID: ${chatId}${threadId ? `\nThread ID: ${threadId}` : ''}`);
    return new Response('ok');
  }

  if (chatId !== env.TELEGRAM_CHAT_ID) return new Response('ok');

  let cid: string | null = m.reply_to_message?.text?.match(TAG_RE)?.[1] ?? null;

  if (!cid && threadId) {
    const analytics = env.ANALYTICS.get(env.ANALYTICS.idFromName('global'));
    const r = await analytics.fetch(`https://analytics/topic-map?threadId=${encodeURIComponent(String(threadId))}`);
    if (r.ok) {
      const d = await r.json<{ cid: string | null }>();
      cid = d.cid;
    }
  }

  if (!cid) {
    await reply('Reply to a visitor message containing #c… (or post inside a visitor Topic) to send a live reply.');
    return new Response('ok');
  }

  const stub = env.CHAT.get(env.CHAT.idFromName(cid));
  const res = await stub.fetch('https://chat/admin', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: m.text }),
  });
  const data = await res.json<{ ok: boolean; online?: number }>().catch(() => ({ ok: false, online: 0 }));
  if (!threadId) {
    await reply(data.ok ? (data.online ? '✓ Delivered live (visitor online).' : '✓ Saved (visitor will see on return).') : 'Failed to deliver.');
  }
  return new Response('ok');
}

async function handleTelegramSetup(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  if (!env.TG_SECRET || url.searchParams.get('secret') !== env.TG_SECRET) {
    return json({ error: 'forbidden' }, 403);
  }
  const r = await tg(env, 'setWebhook', {
    url: `${url.origin}/api/tg/hook`,
    secret_token: env.TG_SECRET,
    allowed_updates: ['message'],
    drop_pending_updates: true,
  });
  return json(r ?? { ok: false, description: 'TELEGRAM_BOT_TOKEN not configured.' });
}

// 3b. Public Contact Form (/api/contact) -> owner email via MAILER + Telegram ping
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

// 4. First-Party Visitor & Click Tracking (/api/t)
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

// 5. Passwordless Email Login (Magic Link + 6-Digit Code) & Sign Out
function adminCookieHeader(req: Request, value: string, maxAge = 2_592_000): string {
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
  return `bh_admin=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

async function handleAdminRequestCode(req: Request, env: Env): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'POST required' }, 405);
  if (!sameOrigin(req)) return json({ error: 'Forbidden origin' }, 403);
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
    return json({ error: 'Please wait 30 seconds before requesting another code.' }, 429);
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
    if (url.pathname === '/api/chat/verify') return handleChatVerify(req, env);
    if (url.pathname === '/api/chat/ws') return handleChatWs(req, env);
    if (url.pathname === '/api/tg/hook') {
      return req.method === 'POST' ? handleTelegramHook(req, env) : json({ error: 'POST required' }, 405);
    }
    if (url.pathname === '/api/tg/setup') return handleTelegramSetup(req, env);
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
          maskedEmail: maskEmail(env.NOTIFY_EMAIL),
          hasEmailLogin: Boolean(env.MAILER && env.NOTIFY_EMAIL),
          hasTelegram: Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID),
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

    // Admin Live Chat Management & Optional Local LLM Controls
    if (url.pathname === '/api/admin/chats') {
      if (!(await isAdminAuthorized(req, env))) return json({ error: 'unauthorized' }, 401);
      const analytics = env.ANALYTICS.get(env.ANALYTICS.idFromName('global'));
      const res = await analytics.fetch('https://analytics/chat-index/list');
      if (!res.ok) return json({ error: 'Chat index temporarily unavailable (HTTP ' + res.status + ').' }, 502);
      const data = await res.json<{
        threads: unknown[];
        totalUnread: number;
        llm: { enabled: boolean; usedToday: number; cooldownUntil: number; failCount: number };
      }>().catch(() => null);
      if (!data) return json({ error: 'Chat index returned a bad payload.' }, 502);
      return json({
        ...data,
        llm: {
          ...data.llm,
          configured: isLlmConfigured(env),
          dailyLimit: getLlmDailyLimit(env),
          model: env.LLM_MODEL || 'local',
        },
      });
    }

    if (url.pathname === '/api/admin/chat') {
      if (!(await isAdminAuthorized(req, env))) return json({ error: 'unauthorized' }, 401);
      const cid = url.searchParams.get('cid') || '';
      if (!CID_RE.test(cid)) return json({ error: 'Invalid chat id' }, 400);
      const stub = env.CHAT.get(env.CHAT.idFromName(cid));
      const stateRes = await stub.fetch('https://chat/state', { headers: { 'x-chat-id': cid } });
      if (!stateRes.ok) return json({ error: 'Conversation temporarily unavailable (HTTP ' + stateRes.status + ').' }, 502);
      const state = await stateRes.json<{
        cid: string;
        meta: Record<string, string>;
        online: number;
        messages: unknown[];
      }>().catch(() => null);
      if (!state) return json({ error: 'Conversation returned a bad payload.' }, 502);
      const analytics = env.ANALYTICS.get(env.ANALYTICS.idFromName('global'));
      ctx.waitUntil(
        analytics.fetch('https://analytics/chat-index/read', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ cid }),
        }),
      );
      return json(state);
    }

    if (url.pathname === '/api/admin/chat/reply' && req.method === 'POST') {
      if (!(await isAdminAuthorized(req, env))) return json({ error: 'unauthorized' }, 401);
      if (!sameOrigin(req)) return json({ error: 'Forbidden origin' }, 403);
      const body = await req.json<{ cid?: string; text?: string }>().catch(() => null);
      const cid = String(body?.cid || '').trim();
      const text = String(body?.text || '').trim();
      if (!CID_RE.test(cid) || !text) return json({ error: 'Invalid cid or text' }, 400);
      const stub = env.CHAT.get(env.CHAT.idFromName(cid));
      const r = await stub.fetch('https://chat/admin', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-chat-id': cid },
        body: JSON.stringify({ text, mirrorTelegram: true }),
      });
      return new Response(r.body, {
        status: r.status,
        headers: { 'content-type': 'application/json; charset=utf-8', 'x-robots-tag': 'noindex' },
      });
    }

    if (url.pathname === '/api/admin/chat/control' && req.method === 'POST') {
      if (!(await isAdminAuthorized(req, env))) return json({ error: 'unauthorized' }, 401);
      if (!sameOrigin(req)) return json({ error: 'Forbidden origin' }, 403);
      const body = await req.json<{ cid?: string; status?: string; aiPaused?: boolean; remove?: boolean }>().catch(() => null);
      const cid = String(body?.cid || '').trim();
      if (!CID_RE.test(cid)) return json({ error: 'Invalid chat id' }, 400);
      const stub = env.CHAT.get(env.CHAT.idFromName(cid));
      const analytics = env.ANALYTICS.get(env.ANALYTICS.idFromName('global'));
      await Promise.all([
        stub.fetch('https://chat/control', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-chat-id': cid },
          body: JSON.stringify({
            aiPaused: body?.aiPaused,
            status: body?.status,
            clear: Boolean(body?.remove),
          }),
        }),
        analytics.fetch('https://analytics/chat-index/control', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            cid,
            status: body?.status,
            aiPaused: body?.aiPaused,
            remove: Boolean(body?.remove),
          }),
        }),
      ]);
      return json({ ok: true });
    }

    if (url.pathname === '/api/admin/llm-config' && req.method === 'POST') {
      if (!(await isAdminAuthorized(req, env))) return json({ error: 'unauthorized' }, 401);
      if (!sameOrigin(req)) return json({ error: 'Forbidden origin' }, 403);
      const body = await req.json<{ enabled?: boolean }>().catch(() => null);
      const analytics = env.ANALYTICS.get(env.ANALYTICS.idFromName('global'));
      return analytics.fetch('https://analytics/llm/config', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ enabled: Boolean(body?.enabled) }),
      });
    }

    if (url.pathname === '/api/admin/llm-test' && req.method === 'POST') {
      if (!(await isAdminAuthorized(req, env))) return json({ error: 'unauthorized' }, 401);
      if (!sameOrigin(req)) return json({ error: 'Forbidden origin' }, 403);
      const res = await testLocalLlm(env);
      return json(res);
    }

    if (url.pathname.startsWith('/api/')) return json({ error: 'Not found' }, 404);

    return env.ASSETS.fetch(req);
  },
} satisfies ExportedHandler<Env>;
