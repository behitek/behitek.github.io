// One Durable Object per conversation. The visitor talks over a hibernating WebSocket;
// the owner answers from Telegram (reply to the relayed message), which lands here via /admin.
import { DurableObject } from 'cloudflare:workers';
import type { Env } from '../env';
import { mailOwner, tgToOwner } from './notify';

type Who = 'v' | 'a';
type Row = {
  id: number;
  ts: number;
  who: Who;
  body: string;
};

const MAX_LEN = 1000;
const PER_MINUTE = 6;
const PER_DAY = 80;
const MAIL_GAP_MS = 2 * 60 * 60 * 1000;

type Lang = 'vi' | 'en';
const asLang = (v: unknown): Lang => (v === 'en' ? 'en' : 'vi');

/** What the visitor sees, per page locale. Everything sent to the owner (Telegram, email) stays Vietnamese. */
const VISITOR = {
  vi: {
    request: (host: string) => `Yêu cầu đề xuất cho ${host}`,
    resend: (host: string) => `Gửi lại yêu cầu đề xuất cho ${host}`,
    contact: 'Liên hệ',
    note: 'Ghi chú',
    tooFast: 'Bạn gửi hơi nhanh. Đợi một phút rồi gửi tiếp nhé.',
    dayLimit: 'Cuộc trò chuyện đã đạt giới hạn hôm nay. Hãy gửi email cho tôi.',
  },
  en: {
    request: (host: string) => `Proposal request for ${host}`,
    resend: (host: string) => `Proposal request sent again for ${host}`,
    contact: 'Contact',
    note: 'Note',
    tooFast: 'You are sending a little fast. Wait a minute before the next message.',
    dayLimit: 'This conversation has reached today\'s limit. Please email me instead.',
  },
};

/** Line for the owner's Telegram/email when the visitor is on the English site. */
const langLine = (lang: string | null) => (lang === 'en' ? 'Ngôn ngữ: English (khách xem trang tiếng Anh)' : '');

export class ChatRoom extends DurableObject<Env> {
  private sql: SqlStorage;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS msg (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, who TEXT NOT NULL, body TEXT NOT NULL)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)`);
  }

  private get(k: string) {
    const r = this.sql.exec<{ v: string }>(`SELECT v FROM meta WHERE k = ?`, k).toArray();
    return r[0]?.v ?? null;
  }
  private set(k: string, v: string) {
    this.sql.exec(`INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v`, k, v);
  }
  private history(): Row[] {
    return this.sql.exec<Row>(`SELECT id, ts, who, body FROM msg ORDER BY id DESC LIMIT 100`).toArray().reverse();
  }
  private add(who: Who, body: string): Row {
    const ts = Date.now();
    const id = this.sql.exec<{ id: number }>(`INSERT INTO msg (ts, who, body) VALUES (?, ?, ?) RETURNING id`, ts, who, body).one().id;
    return { id, ts, who, body };
  }
  private broadcast(data: unknown) {
    const s = JSON.stringify(data);
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(s);
      } catch {
        /* closing socket */
      }
    }
  }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const cid = req.headers.get('x-chat-id') || '';
    if (cid && !this.get('cid')) this.set('cid', cid);

    if (url.pathname === '/ws') {
      if (req.headers.get('upgrade') !== 'websocket') return new Response('expected websocket', { status: 426 });
      const pair = new WebSocketPair();
      const lang = asLang(url.searchParams.get('lang'));
      this.ctx.acceptWebSocket(pair[1]);
      pair[1].serializeAttachment({ lang });
      this.set('lang', lang);
      pair[1].send(JSON.stringify({ type: 'hist', items: this.history(), contact: this.get('contact') || '' }));
      return new Response(null, { status: 101, webSocket: pair[0] });
    }

    if (url.pathname === '/admin' && req.method === 'POST') {
      const { text } = await req.json<{ text: string }>();
      const body = String(text || '').trim().slice(0, 4000);
      if (!body) return Response.json({ ok: false });
      const row = this.add('a', body);
      this.set('answered', String(row.ts));
      this.broadcast({ type: 'msg', ...row });
      return Response.json({ ok: true, online: this.ctx.getWebSockets().length });
    }
    if (url.pathname === '/request' && req.method === 'POST') {
      // A proposal request from the homepage form: becomes the visitor's first message in this conversation.
      const r = await req.json<{ url: string; host: string; contact: string; note?: string; dup: boolean; lang?: string }>();
      const lang = asLang(r.lang);
      const V = VISITOR[lang];
      this.set('contact', r.contact);
      this.set('lang', lang);
      this.set('page', lang === 'en' ? '/en/ (form đề xuất)' : '/ (form đề xuất)');
      if (!this.get('started')) this.set('started', String(Date.now()));
      const body = [
        r.dup ? V.resend(r.host) : V.request(r.host),
        `${V.contact}: ${r.contact}`,
        r.note ? `${V.note}: ${r.note}` : '',
      ]
        .filter(Boolean)
        .join('\n');
      const row = this.add('v', body);
      this.broadcast({ type: 'msg', ...row });
      this.broadcast({ type: 'contact', value: r.contact });
      const cid = this.get('cid');
      await tgToOwner(
        this.env,
        [
          r.dup ? `Yêu cầu trùng (website đã có yêu cầu trước đó)` : `Yêu cầu đề xuất mới`,
          `Website: ${r.url}`,
          `Liên hệ: ${r.contact}`,
          r.note ? `Ghi chú: ${r.note}` : '',
          langLine(lang),
          '',
          `#c${cid}`,
          'Trả lời (Reply) tin này để nhắn cho khách trong khung chat.',
        ]
          .filter((l, i, a) => l !== '' || (a[i - 1] ?? '') !== '')
          .join('\n'),
      );
      if (!r.dup) {
        this.set('mailed', String(Date.now()));
        this.ctx.waitUntil(
          mailOwner(
            this.env,
            `Yêu cầu đề xuất: ${r.host}`,
            `Website: ${r.url}\nLiên hệ: ${r.contact}\n${r.note ? `Ghi chú: ${r.note}\n` : ''}${lang === 'en' ? `${langLine(lang)}\n` : ''}\nHẹn gửi đề xuất trong 2 ngày làm việc.\nTrả lời khách trong Telegram (Reply vào tin có mã #c${cid}) hoặc liên hệ trực tiếp.`,
          ),
        );
      }
      return Response.json({ ok: true });
    }
    return new Response('not found', { status: 404 });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== 'string' || raw.length > 4000) return;
    let m: { type?: string; text?: string; page?: string };
    try {
      m = JSON.parse(raw);
    } catch {
      return;
    }
    const err = (text: string) => ws.send(JSON.stringify({ type: 'err', text }));
    const V = VISITOR[asLang((ws.deserializeAttachment() as { lang?: string } | null)?.lang)];

    if (m.type === 'contact') {
      const v = String(m.text || '').trim().slice(0, 120);
      if (!v) return;
      this.set('contact', v);
      ws.send(JSON.stringify({ type: 'contact', value: v }));
      await tgToOwner(this.env, `Khách để lại liên hệ: ${v}\n#c${this.get('cid')}`);
      return;
    }
    if (m.type !== 'msg') return;

    const body = String(m.text || '').trim().replace(/\s+\n/g, '\n').slice(0, MAX_LEN);
    if (!body) return;
    const now = Date.now();
    const count = (since: number) =>
      this.sql.exec<{ n: number }>(`SELECT COUNT(*) AS n FROM msg WHERE who = 'v' AND ts > ?`, since).one().n;
    if (count(now - 60_000) >= PER_MINUTE) return err(V.tooFast);
    if (count(now - 86_400_000) >= PER_DAY) return err(V.dayLimit);

    const first = !this.get('started');
    if (first) this.set('started', String(now));
    if (m.page) this.set('page', String(m.page).slice(0, 200));
    const row = this.add('v', body);
    this.broadcast({ type: 'msg', ...row });

    const cid = this.get('cid');
    const contact = this.get('contact');
    const page = this.get('page');
    const lines = [
      first ? 'Cuộc trò chuyện mới trên behitek.com' : 'Tin nhắn mới',
      page ? `Trang: ${page}` : '',
      contact ? `Liên hệ: ${contact}` : '',
      langLine(this.get('lang')),
      '',
      body,
      '',
      `#c${cid}`,
      'Trả lời (Reply) tin này để nhắn lại cho khách.',
    ].filter((l, i, a) => l !== '' || (a[i - 1] ?? '') !== '');
    await tgToOwner(this.env, lines.join('\n'));

    // Email only on a new conversation, or when it has been quiet for 2 hours and nobody answered.
    const lastMail = Number(this.get('mailed') || 0);
    const answered = Number(this.get('answered') || 0);
    if (first || (now - lastMail > MAIL_GAP_MS && answered < lastMail)) {
      this.set('mailed', String(now));
      this.ctx.waitUntil(
        mailOwner(
          this.env,
          first ? `Khách mới nhắn trên behitek.com` : `Khách vẫn đang chờ trả lời`,
          `${body}\n\n${page ? `Trang: ${page}\n` : ''}${contact ? `Liên hệ: ${contact}\n` : ''}\nTrả lời trong Telegram (Reply vào tin có mã #c${cid}).`,
        ),
      );
    }
  }

  async webSocketClose(ws: WebSocket, code: number) {
    try {
      ws.close(code === 1005 ? 1000 : code, 'bye');
    } catch {
      /* already closed */
    }
  }
}

/** Registry of proposal requests: one free proposal per website (keyed by normalised host). */
export class Leads extends DurableObject<Env> {
  private sql: SqlStorage;
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS lead (host TEXT PRIMARY KEY, cid TEXT NOT NULL, contact TEXT NOT NULL, ts INTEGER NOT NULL)`);
  }
  async fetch(req: Request): Promise<Response> {
    const { host, cid, contact } = await req.json<{ host: string; cid: string; contact: string }>();
    const prev = this.sql.exec<{ cid: string }>(`SELECT cid FROM lead WHERE host = ?`, host).toArray()[0];
    if (prev) return Response.json({ dup: true, cid: prev.cid });
    this.sql.exec(`INSERT INTO lead (host, cid, contact, ts) VALUES (?, ?, ?, ?)`, host, cid, contact, Date.now());
    return Response.json({ dup: false, cid });
  }
}

/** Tiny per-day counter (was the AI review budget; kept for future rate budgets). */
export class Quota extends DurableObject<Env> {
  async fetch(req: Request): Promise<Response> {
    const limit = Number(new URL(req.url).searchParams.get('limit') || 150);
    const day = new Date().toISOString().slice(0, 10);
    const n = ((await this.ctx.storage.get<number>(day)) || 0) + 1;
    if (n > limit) return Response.json({ ok: false, n });
    await this.ctx.storage.put(day, n);
    return Response.json({ ok: true, n });
  }
}
