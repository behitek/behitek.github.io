import { DurableObject } from 'cloudflare:workers';
import type { Env } from './worker/env';
import { TAG_RE, tg } from './worker/telegram';
import { renderAdminHtml } from './worker/admin-ui';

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
  if (!origin) return true; // sendBeacon / same-origin WS upgrades may omit Origin in some contexts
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

async function hmacHex(secret: string, data: string): Promise<string> {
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
  if (!env.TURNSTILE_SECRET) return true; // local dev without TURNSTILE_SECRET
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

// 1. Live Chat Turnstile Verification -> returns signed session token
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

  // Resolve target visitor cid: 1) via Reply tag #c<cid>, 2) via Forum Topic mapping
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

// 5. Private Admin Analytics Auth + Dashboard
async function isAdminAuthorized(req: Request, env: Env): Promise<boolean> {
  if (!env.ADMIN_SECRET) return true; // Local dev convenience when ADMIN_SECRET is unset
  const auth = req.headers.get('authorization');
  if (auth === `Bearer ${env.ADMIN_SECRET}`) return true;
  const cookie = req.headers.get('cookie') || '';
  const m = cookie.match(/(?:^|;\s*)bh_admin=([^;]+)/);
  if (!m) return false;
  const expected = await hmacHex(env.ADMIN_SECRET, 'admin-session-v1');
  return m[1] === expected;
}

async function handleAdminLogin(req: Request, env: Env): Promise<Response> {
  if (req.method !== 'POST') return new Response('POST required', { status: 405 });
  const form = await req.formData().catch(() => null);
  const secret = String(form?.get('secret') || '');
  if (!env.ADMIN_SECRET || secret !== env.ADMIN_SECRET) {
    return new Response('Invalid credentials', { status: 403 });
  }
  const token = await hmacHex(env.ADMIN_SECRET, 'admin-session-v1');
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
  return new Response(null, {
    status: 302,
    headers: {
      location: '/admin',
      'set-cookie': `bh_admin=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800${secure}`,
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

    // Private Admin Console & Analytics APIs
    if (url.pathname === '/api/admin/login') return handleAdminLogin(req, env);
    if (url.pathname === '/admin' || url.pathname === '/admin/') {
      const authed = await isAdminAuthorized(req, env);
      return new Response(renderAdminHtml(!authed, !env.ADMIN_SECRET), {
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'x-robots-tag': 'noindex, nofollow',
        },
      });
    }
    if (url.pathname === '/api/admin/stats') {
      if (!(await isAdminAuthorized(req, env))) return json({ error: 'unauthorized' }, 401);
      const analytics = env.ANALYTICS.get(env.ANALYTICS.idFromName('global'));
      return analytics.fetch('https://analytics/stats');
    }
    if (url.pathname === '/api/admin/visitor') {
      if (!(await isAdminAuthorized(req, env))) return json({ error: 'unauthorized' }, 401);
      const vid = url.searchParams.get('vid') || '';
      const analytics = env.ANALYTICS.get(env.ANALYTICS.idFromName('global'));
      return analytics.fetch(`https://analytics/visitor?vid=${encodeURIComponent(vid)}`);
    }

    if (url.pathname.startsWith('/api/')) return json({ error: 'Not found' }, 404);

    return env.ASSETS.fetch(req);
  },
} satisfies ExportedHandler<Env>;
