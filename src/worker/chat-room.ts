import { DurableObject } from 'cloudflare:workers';
import type { Env } from './env';
import { tgCreateTopic, tgSendToOwner } from './telegram';

type Who = 'v' | 'a';
type Lang = 'en' | 'vi';

type MsgRow = {
  id: number;
  ts: number;
  who: Who;
  body: string;
};

const MAX_LEN = 1000;
const PER_MINUTE = 8;
const PER_DAY = 100;

const asLang = (v: unknown): Lang => (v === 'vi' ? 'vi' : 'en');

const ERR_TEXT = {
  en: {
    tooFast: 'You are sending messages too quickly. Please wait a moment.',
    dayLimit: 'Daily message limit reached for this session. Please email hello@behitek.com.',
  },
  vi: {
    tooFast: 'Bạn gửi tin hơi nhanh. Đợi một chút rồi gửi tiếp nhé.',
    dayLimit: 'Phiên trò chuyện đã đạt giới hạn hôm nay. Bạn hãy gửi email tới hello@behitek.com nhé.',
  },
};

export class ChatRoom extends DurableObject<Env> {
  private sql: SqlStorage;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(
      `CREATE TABLE IF NOT EXISTS msg (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, who TEXT NOT NULL, body TEXT NOT NULL)`,
    );
    this.sql.exec(`CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)`);
  }

  private getMeta(k: string): string | null {
    const r = this.sql.exec<{ v: string }>(`SELECT v FROM meta WHERE k = ?`, k).toArray();
    return r[0]?.v ?? null;
  }

  private setMeta(k: string, v: string) {
    this.sql.exec(`INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v`, k, v);
  }

  private history(): MsgRow[] {
    return this.sql
      .exec<MsgRow>(`SELECT id, ts, who, body FROM msg ORDER BY id DESC LIMIT 100`)
      .toArray()
      .reverse();
  }

  private addMsg(who: Who, body: string): MsgRow {
    const ts = Date.now();
    const id = this.sql
      .exec<{ id: number }>(`INSERT INTO msg (ts, who, body) VALUES (?, ?, ?) RETURNING id`, ts, who, body)
      .one().id;
    return { id, ts, who, body };
  }

  private broadcast(data: unknown) {
    const raw = JSON.stringify(data);
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(raw);
      } catch {
        // closing socket
      }
    }
  }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const cid = req.headers.get('x-chat-id') || '';
    if (cid && !this.getMeta('cid')) this.setMeta('cid', cid);

    if (url.pathname === '/ws') {
      if (req.headers.get('upgrade') !== 'websocket') return new Response('expected websocket', { status: 426 });
      const lang = asLang(url.searchParams.get('lang'));
      const vid = url.searchParams.get('vid') || '';
      const country = req.headers.get('x-visitor-country') || '';
      if (vid) this.setMeta('vid', vid.slice(0, 60));
      if (country) this.setMeta('country', country.slice(0, 12));
      this.setMeta('lang', lang);

      const pair = new WebSocketPair();
      this.ctx.acceptWebSocket(pair[1]);
      pair[1].serializeAttachment({ lang });
      pair[1].send(JSON.stringify({ type: 'hist', items: this.history() }));
      return new Response(null, { status: 101, webSocket: pair[0] });
    }

    if (url.pathname === '/admin' && req.method === 'POST') {
      const { text } = await req.json<{ text: string }>();
      const body = String(text || '').trim().slice(0, 4000);
      if (!body) return Response.json({ ok: false });
      const row = this.addMsg('a', body);
      this.setMeta('answered', String(row.ts));
      this.broadcast({ type: 'msg', ...row });
      return Response.json({ ok: true, online: this.ctx.getWebSockets().length });
    }

    return new Response('not found', { status: 404 });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== 'string' || raw.length > 4000) return;
    let payload: { type?: string; text?: string; page?: string; name?: string; contact?: string };
    try {
      payload = JSON.parse(raw);
    } catch {
      return;
    }

    if (payload.type === 'profile') {
      const name = String(payload.name || '').trim().slice(0, 80);
      const contact = String(payload.contact || '').trim().slice(0, 120);
      const prevName = this.getMeta('name') || '';
      const prevContact = this.getMeta('contact') || '';
      if (name) this.setMeta('name', name);
      if (contact) this.setMeta('contact', contact);
      // If chat already started and visitor just added/updated contact info, notify Telegram
      if (this.getMeta('started') && (name !== prevName || contact !== prevContact) && (name || contact)) {
        const cid = this.getMeta('cid') || 'unknown';
        const threadId = this.getMeta('thread_id') ? Number(this.getMeta('thread_id')) : null;
        const details = [name ? `Name: ${name}` : '', contact ? `Contact: ${contact}` : ''].filter(Boolean).join(' · ');
        await tgSendToOwner(this.env, `👤 Visitor shared contact: ${details}\n#c${cid}`, threadId);
      }
      return;
    }

    if (payload.type !== 'msg') return;

    if (payload.name) this.setMeta('name', String(payload.name).trim().slice(0, 80));
    if (payload.contact) this.setMeta('contact', String(payload.contact).trim().slice(0, 120));

    const lang = asLang((ws.deserializeAttachment() as { lang?: string } | null)?.lang);
    const body = String(payload.text || '').trim().replace(/\s+\n/g, '\n').slice(0, MAX_LEN);
    if (!body) return;

    const now = Date.now();
    const countSince = (since: number) =>
      this.sql.exec<{ n: number }>(`SELECT COUNT(*) AS n FROM msg WHERE who = 'v' AND ts > ?`, since).one().n;

    if (countSince(now - 60_000) >= PER_MINUTE) {
      ws.send(JSON.stringify({ type: 'err', text: ERR_TEXT[lang].tooFast }));
      return;
    }
    if (countSince(now - 86_400_000) >= PER_DAY) {
      ws.send(JSON.stringify({ type: 'err', text: ERR_TEXT[lang].dayLimit }));
      return;
    }

    const isFirst = !this.getMeta('started');
    if (isFirst) this.setMeta('started', String(now));
    const page = String(payload.page || '/').slice(0, 200);
    this.setMeta('page', page);

    const row = this.addMsg('v', body);
    this.broadcast({ type: 'msg', ...row });

    const cid = this.getMeta('cid') || 'unknown';
    const country = this.getMeta('country') || '';
    const vid = this.getMeta('vid') || '';
    const visitorName = this.getMeta('name') || '';
    const visitorContact = this.getMeta('contact') || '';

    // Create a Telegram Forum Topic per visitor if TELEGRAM_USE_TOPICS=1
    let threadId: number | null = this.getMeta('thread_id') ? Number(this.getMeta('thread_id')) : null;
    if (!threadId && this.env.TELEGRAM_USE_TOPICS === '1') {
      const whoLabel = visitorName || `#${cid.slice(0, 8)}`;
      const topicTitle = `${country ? `[${country}] ` : ''}${whoLabel} · ${page}`;
      threadId = await tgCreateTopic(this.env, topicTitle);
      if (threadId) {
        this.setMeta('thread_id', String(threadId));
        const analytics = this.env.ANALYTICS.get(this.env.ANALYTICS.idFromName('global'));
        await analytics.fetch('https://analytics/topic-map', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ threadId: String(threadId), cid }),
        });
      }
    }

    // Attach recent page journey on the visitor's first message
    let journeyLine = '';
    if (isFirst && vid) {
      try {
        const analytics = this.env.ANALYTICS.get(this.env.ANALYTICS.idFromName('global'));
        const r = await analytics.fetch(`https://analytics/visitor-trail?vid=${encodeURIComponent(vid)}`);
        if (r.ok) {
          const d = await r.json<{ trail: string[] }>();
          if (d.trail?.length) journeyLine = `Journey: ${d.trail.join(' -> ')}`;
        }
      } catch {
        // ignore analytics lookup failure
      }
    }

    const identityParts = [
      visitorName ? `Name: ${visitorName}` : '',
      visitorContact ? `Contact: ${visitorContact}` : '',
    ].filter(Boolean);

    const lines = [
      isFirst ? `💬 New chat on behitek.com` : `💬 Visitor reply`,
      identityParts.length ? identityParts.join(' · ') : 'Anonymous visitor',
      `Page: ${page} · Lang: ${lang.toUpperCase()}${country ? ` · ${country}` : ''}`,
      journeyLine,
      '',
      body,
      '',
      `#c${cid}`,
      threadId ? 'Reply directly in this Topic to respond live.' : 'Reply to this message to respond live.',
    ].filter((l, i, arr) => l !== '' || (arr[i - 1] ?? '') !== '');

    await tgSendToOwner(this.env, lines.join('\n'), threadId);
  }

  async webSocketClose(ws: WebSocket, code: number) {
    try {
      ws.close(code === 1005 ? 1000 : code, 'bye');
    } catch {
      // already closed
    }
  }
}
