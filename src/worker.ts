// Cloudflare Worker: serves the static Astro build, the proposal request form and live chat.
// The website judge (lib/audit.ts) and AI review (lib/review.ts) are internal tools now: no public routes.
import { normalizeTarget, AuditInputError } from './lib/audit';
import { tg, TAG_RE } from './chat/notify';
import { handleSnapshot, snapshotUrl } from './lib/snapshot';
import type { Env } from './env';

export { ChatRoom, Leads, Quota } from './chat/room';

const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'x-robots-tag': 'noindex',
      ...extra,
    },
  });

const clientIp = (req: Request) => req.headers.get('cf-connecting-ip') || 'unknown';

/** Same-site browser requests only: the chat and the paid AI review are not public APIs. */
function sameOrigin(req: Request) {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  const o = new URL(origin).host;
  const self = new URL(req.url).host;
  return o === self || o === 'behitek.com' || o === 'www.behitek.com' || o.startsWith('localhost:');
}

const CID_RE = /^[A-Za-z0-9_-]{16,40}$/;

async function verifyTurnstile(env: Env, token: string, ip: string) {
  if (!env.TURNSTILE_SECRET) return true; // local dev without the secret
  if (!token) return false;
  const form = new FormData();
  form.append('secret', env.TURNSTILE_SECRET);
  form.append('response', token);
  form.append('remoteip', ip);
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
  const d = await r.json<{ success: boolean }>().catch(() => ({ success: false }));
  return d.success;
}

type Lang = 'vi' | 'en';
const asLang = (v: unknown): Lang => (v === 'en' ? 'en' : 'vi');

/** Visitor-facing errors of /api/request, per page locale (the form sends `lang`). */
const REQ_ERR = {
  vi: {
    tooLong: 'Nội dung quá dài.',
    badData: 'Dữ liệu không hợp lệ.',
    badSession: 'Phiên không hợp lệ. Tải lại trang rồi thử lại.',
    noContact: 'Hãy để lại Zalo, số điện thoại hoặc email.',
    badUrl: 'Địa chỉ website không hợp lệ.',
    tooFast: 'Bạn gửi hơi nhanh. Đợi một phút rồi thử lại.',
    turnstile: 'Không xác minh được trình duyệt. Thử lại hoặc nhắn tin trực tiếp.',
  },
  en: {
    tooLong: 'That is too long.',
    badData: 'The form data is not valid.',
    badSession: 'Your session is not valid. Reload the page and try again.',
    noContact: 'Please leave a Zalo, phone number or email.',
    badUrl: 'That website address is not valid.',
    tooFast: 'You are sending a little fast. Wait a minute and try again.',
    turnstile: 'Couldn’t verify your browser. Try again or message me directly.',
  },
} satisfies Record<Lang, Record<string, string>>;

/** English for the input errors normalizeTarget() throws (src/lib/audit.ts keeps Vietnamese for internal use). */
const AUDIT_INPUT_EN: Record<string, string> = {
  'Hãy nhập tên miền, ví dụ: yourcompany.com': 'Enter a domain name, for example: yourcompany.com',
  'Địa chỉ quá dài.': 'That address is too long.',
  'Địa chỉ không hợp lệ. Ví dụ đúng: yourcompany.com': 'That address is not valid. A valid example: yourcompany.com',
  'Chỉ hỗ trợ địa chỉ http hoặc https.': 'Only http and https addresses are supported.',
  'Địa chỉ không được chứa mật khẩu.': 'The address must not contain a password.',
  'Chỉ kiểm tra website chạy ở cổng mặc định.': 'Only websites on the default port can be checked.',
  'Hãy nhập tên miền công khai, không phải địa chỉ IP hay mạng nội bộ.':
    'Enter a public domain name, not an IP address or an internal network.',
};

/** Homepage form: "send your website, get a free improvement proposal". One proposal per website. */
async function handleRequest(req: Request, env: Env): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'Chỉ hỗ trợ POST.' }, 405);
  if (!sameOrigin(req)) return json({ error: 'Không được phép.' }, 403);
  const len = Number(req.headers.get('content-length') || 0);
  if (len > 8000) return json({ error: REQ_ERR.vi.tooLong }, 413);
  const b = await req.json<Record<string, unknown>>().catch(() => null);
  if (!b) return json({ error: REQ_ERR.vi.badData }, 400);
  const lang = asLang(b.lang);
  const E = REQ_ERR[lang];
  const str = (k: string, max: number) => String(b[k] ?? '').trim().slice(0, max);
  const raw = str('url', 300);
  const contact = str('contact', 120);
  const note = str('note', 1000);
  const cid = str('cid', 40);
  const ip = clientIp(req);

  // Honeypot filled: pretend success, do nothing.
  if (str('hp', 200)) return json({ ok: true, dup: false, host: '' });
  if (!CID_RE.test(cid)) return json({ error: E.badSession }, 400);
  if (contact.length < 3) return json({ error: E.noContact }, 400);
  let target: URL;
  try {
    target = normalizeTarget(raw);
  } catch (e) {
    const msg = e instanceof AuditInputError ? (lang === 'en' ? AUDIT_INPUT_EN[e.message] : e.message) : undefined;
    return json({ error: msg ?? E.badUrl }, 400);
  }
  if (env.REQ_LIMIT && !(await env.REQ_LIMIT.limit({ key: ip })).success)
    return json({ error: E.tooFast }, 429);
  if (!(await verifyTurnstile(env, str('token', 4000), ip)))
    return json({ error: E.turnstile }, 403);

  const host = target.hostname.replace(/^www\./, '');
  const reg = await env.LEADS.get(env.LEADS.idFromName('leads')).fetch('https://leads/', {
    method: 'POST',
    body: JSON.stringify({ host, cid, contact }),
  });
  const { dup } = await reg.json<{ dup: boolean }>();
  const room = env.CHAT.get(env.CHAT.idFromName(cid));
  await room.fetch('https://chat/request', {
    method: 'POST',
    headers: { 'x-chat-id': cid },
    body: JSON.stringify({ url: target.toString(), host, contact, note, dup, lang }),
  });
  // Turnstile passed: hand back a short-lived signed URL for a screenshot of their site (hero 3D peel).
  const snap = await snapshotUrl(env, host, cid);
  return json({ ok: true, dup, host, ...(snap ? { snap } : {}) });
}

async function handleChatSocket(req: Request, env: Env): Promise<Response> {
  if (req.headers.get('upgrade') !== 'websocket') return json({ error: 'Cần WebSocket.' }, 426);
  if (!sameOrigin(req)) return json({ error: 'Không được phép.' }, 403);
  const params = new URL(req.url).searchParams;
  const cid = params.get('cid') || '';
  if (!CID_RE.test(cid)) return json({ error: 'Mã hội thoại không hợp lệ.' }, 400);
  if (env.CHAT_LIMIT && !(await env.CHAT_LIMIT.limit({ key: clientIp(req) })).success)
    return json({ error: 'Quá nhiều kết nối.' }, 429);
  const stub = env.CHAT.get(env.CHAT.idFromName(cid));
  const headers = new Headers(req.headers);
  headers.set('x-chat-id', cid);
  return stub.fetch(new Request(`https://chat/ws?lang=${asLang(params.get('lang'))}`, { headers }));
}

interface TgUpdate {
  message?: {
    chat: { id: number };
    text?: string;
    reply_to_message?: { text?: string };
  };
}

/** Telegram webhook: the owner replies to a relayed message and the reply goes to that visitor. */
async function handleTelegram(req: Request, env: Env): Promise<Response> {
  if (!env.TG_SECRET || req.headers.get('x-telegram-bot-api-secret-token') !== env.TG_SECRET)
    return new Response('forbidden', { status: 403 });
  const update = await req.json<TgUpdate>().catch(() => null);
  const m = update?.message;
  if (!m?.text) return new Response('ok');
  const chatId = String(m.chat.id);
  const say = (text: string) => tg(env, 'sendMessage', { chat_id: chatId, text });

  if (/^\/(start|id)\b/.test(m.text)) {
    await say(`Chat ID của bạn: ${chatId}`);
    return new Response('ok');
  }
  if (chatId !== env.TELEGRAM_CHAT_ID) return new Response('ok');

  const tag = m.reply_to_message?.text?.match(TAG_RE);
  if (!tag) {
    await say('Hãy Reply vào tin nhắn có mã #c… của khách để trả lời họ.');
    return new Response('ok');
  }
  const stub = env.CHAT.get(env.CHAT.idFromName(tag[1]));
  const r = await stub.fetch('https://chat/admin', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: m.text }),
  });
  const res = await r.json<{ ok: boolean; online?: number }>();
  await say(res.ok ? (res.online ? 'Đã gửi, khách đang mở trang.' : 'Đã lưu. Khách sẽ thấy khi mở lại trang.') : 'Không gửi được.');
  return new Response('ok');
}

/** One-time: point the bot's webhook at this Worker. Guarded by TG_SECRET. */
async function handleTelegramSetup(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  if (!env.TG_SECRET || url.searchParams.get('secret') !== env.TG_SECRET) return json({ error: 'forbidden' }, 403);
  const r = await tg(env, 'setWebhook', {
    url: `${url.origin}/api/tg/hook`,
    secret_token: env.TG_SECRET,
    allowed_updates: ['message'],
    drop_pending_updates: true,
  });
  return json(r ?? { ok: false, description: 'TELEGRAM_BOT_TOKEN chưa được đặt.' });
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    switch (url.pathname) {
      case '/api/request':
        return handleRequest(req, env);
      case '/api/snapshot':
        return handleSnapshot(req, env, ctx);
      case '/api/chat/ws':
        return handleChatSocket(req, env);
      case '/api/tg/hook':
        return req.method === 'POST' ? handleTelegram(req, env) : json({ error: 'POST' }, 405);
      case '/api/tg/setup':
        return handleTelegramSetup(req, env);
    }
    if (url.pathname.startsWith('/api/')) return json({ error: 'Không tìm thấy.' }, 404);
    return env.ASSETS.fetch(req);
  },
} satisfies ExportedHandler<Env>;
