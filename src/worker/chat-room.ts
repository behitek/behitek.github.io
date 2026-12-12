import { DurableObject } from 'cloudflare:workers';
import type { Env } from './env';
import { tgCreateTopic, tgSendToOwner } from './telegram';
import { askLocalLlm, getLlmDailyLimit, isLlmConfigured, wantsHumanHandoff } from './llm';

type Who = 'v' | 'a' | 'b';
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
const AI_PER_MINUTE = 3;
const AI_PER_DAY = 12;

const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
const PHONE_RE = /(?:\+84|0)(?:3|5|7|8|9)\d{8}\b|\+\d{1,3}[\s.-]?\(?\d{2,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,4}/;

const asLang = (v: unknown): Lang => (v === 'vi' ? 'vi' : 'en');

const ERR_TEXT = {
  en: {
    tooFast: 'You are sending messages too quickly. Please wait a moment.',
    dayLimit: 'Daily message limit reached for this session. Please email hello@behitek.com.',
    handoff: 'Got it! I have stepped aside and notified Hieu directly so he can reply to you personally.',
  },
  vi: {
    tooFast: 'Bạn gửi tin hơi nhanh. Đợi một chút rồi gửi tiếp nhé.',
    dayLimit: 'Phiên trò chuyện đã đạt giới hạn hôm nay. Bạn hãy gửi email tới hello@behitek.com nhé.',
    handoff: 'Đã rõ! Mình đã chuyển tin nhắn trực tiếp cho Hiếu để Hiếu trả lời bạn nhé.',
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

  private allMeta(): Record<string, string> {
    const rows = this.sql.exec<{ k: string; v: string }>(`SELECT k, v FROM meta`).toArray();
    const out: Record<string, string> = {};
    for (const r of rows) out[r.k] = r.v;
    return out;
  }

  private history(): MsgRow[] {
    return this.sql
      .exec<MsgRow>(`SELECT id, ts, who, body FROM msg ORDER BY id DESC LIMIT 120`)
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

  private async syncIndex(extra: Record<string, unknown> = {}) {
    const cid = this.getMeta('cid') || '';
    if (!cid) return;
    try {
      const analytics = this.env.ANALYTICS.get(this.env.ANALYTICS.idFromName('global'));
      await analytics.fetch('https://analytics/chat-index/upsert', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          cid,
          vid: this.getMeta('vid') || '',
          name: this.getMeta('name') || '',
          contact: this.getMeta('contact') || '',
          lang: this.getMeta('lang') || 'en',
          country: this.getMeta('country') || '',
          page: this.getMeta('page') || '/',
          route: this.getMeta('route') || '',
          aiPaused: this.getMeta('ai_paused') === '1',
          ...extra,
        }),
      });
    } catch {
      // non-fatal index sync failure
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
      pair[1].send(
        JSON.stringify({
          type: 'hist',
          items: this.history(),
          meta: {
            name: this.getMeta('name') || '',
            contact: this.getMeta('contact') || '',
            route: this.getMeta('route') || '',
            aiPaused: this.getMeta('ai_paused') === '1',
          },
        }),
      );
      return new Response(null, { status: 101, webSocket: pair[0] });
    }

    if (url.pathname === '/state') {
      return Response.json({
        cid: this.getMeta('cid') || cid,
        meta: this.allMeta(),
        online: this.ctx.getWebSockets().length,
        messages: this.history(),
      });
    }

    if (url.pathname === '/admin' && req.method === 'POST') {
      const { text, mirrorTelegram } = await req.json<{ text: string; mirrorTelegram?: boolean }>();
      const body = String(text || '').trim().slice(0, 4000);
      if (!body) return Response.json({ ok: false });
      const row = this.addMsg('a', body);
      this.setMeta('answered', String(row.ts));
      // Human takeover: pause AI auto-replies automatically once Hieu steps in
      this.setMeta('ai_paused', '1');
      this.broadcast({ type: 'msg', ...row });
      this.broadcast({ type: 'status', aiPaused: true });

      await this.syncIndex({
        lastMsg: body,
        lastWho: 'a',
        ts: row.ts,
        resetUnread: true,
        incCount: true,
        aiPaused: true,
      });

      if (mirrorTelegram && this.env.TELEGRAM_BOT_TOKEN && this.env.TELEGRAM_CHAT_ID) {
        const roomCid = this.getMeta('cid') || cid;
        const threadId = this.getMeta('thread_id') ? Number(this.getMeta('thread_id')) : null;
        await tgSendToOwner(this.env, `✅ Replied from /admin:\n${body}\n#c${roomCid}`, threadId);
      }

      return Response.json({ ok: true, row, online: this.ctx.getWebSockets().length });
    }

    if (url.pathname === '/control' && req.method === 'POST') {
      const { aiPaused, status, clear } = await req.json<{
        aiPaused?: boolean;
        status?: string;
        clear?: boolean;
      }>();
      if (clear) {
        this.sql.exec(`DELETE FROM msg`);
        this.sql.exec(`DELETE FROM meta`);
        return Response.json({ ok: true });
      }
      if (aiPaused !== undefined) {
        this.setMeta('ai_paused', aiPaused ? '1' : '0');
        this.broadcast({ type: 'status', aiPaused });
      }
      if (status === 'open' || status === 'resolved') {
        this.setMeta('status', status);
      }
      await this.syncIndex({
        ...(aiPaused !== undefined ? { aiPaused } : {}),
        ...(status ? { status } : {}),
      });
      return Response.json({ ok: true });
    }

    return new Response('not found', { status: 404 });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== 'string' || raw.length > 4000) return;
    let payload: {
      type?: string;
      text?: string;
      page?: string;
      name?: string;
      contact?: string;
      route?: string;
      skipAi?: boolean;
    };
    try {
      payload = JSON.parse(raw);
    } catch {
      return;
    }

    if (payload.type === 'route') {
      const route = String(payload.route || '').trim().slice(0, 40);
      if (route) {
        this.setMeta('route', route);
        if (route === 'human') this.setMeta('ai_paused', '1');
        if (this.getMeta('started')) {
          await this.syncIndex({ route, ...(route === 'human' ? { aiPaused: true } : {}) });
        }
      }
      return;
    }

    if (payload.type === 'profile') {
      const name = String(payload.name || '').trim().slice(0, 80);
      const contact = String(payload.contact || '').trim().slice(0, 120);
      const prevName = this.getMeta('name') || '';
      const prevContact = this.getMeta('contact') || '';
      if (name) this.setMeta('name', name);
      if (contact) this.setMeta('contact', contact);
      if (name || contact) {
        const now = Date.now();
        if (!this.getMeta('started')) this.setMeta('started', String(now));
        await this.syncIndex({
          name: name || prevName,
          contact: contact || prevContact,
          lastMsg: this.getMeta('last_preview') || `Shared contact: ${[name, contact].filter(Boolean).join(' · ')}`,
          lastWho: 'v',
          ts: now,
        });
      }
      if ((name !== prevName || contact !== prevContact) && (name || contact)) {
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
    if (payload.route) {
      const r = String(payload.route).trim().slice(0, 40);
      this.setMeta('route', r);
      if (r === 'human') this.setMeta('ai_paused', '1');
    }

    const lang = asLang((ws.deserializeAttachment() as { lang?: string } | null)?.lang);
    const body = String(payload.text || '').trim().replace(/\s+\n/g, '\n').slice(0, MAX_LEN);
    if (!body) return;

    // Auto-extract email or phone if visitor shared it naturally in chat and no contact is saved yet
    if (!this.getMeta('contact')) {
      const emailMatch = body.match(EMAIL_RE);
      const phoneMatch = !emailMatch ? body.match(PHONE_RE) : null;
      const found = emailMatch?.[0] || phoneMatch?.[0];
      if (found) this.setMeta('contact', found.slice(0, 120));
    }

    const now = Date.now();
    const countSince = (who: Who, since: number) =>
      this.sql.exec<{ n: number }>(`SELECT COUNT(*) AS n FROM msg WHERE who = ? AND ts > ?`, who, since).one().n;

    if (countSince('v', now - 60_000) >= PER_MINUTE) {
      ws.send(JSON.stringify({ type: 'err', text: ERR_TEXT[lang].tooFast }));
      return;
    }
    if (countSince('v', now - 86_400_000) >= PER_DAY) {
      ws.send(JSON.stringify({ type: 'err', text: ERR_TEXT[lang].dayLimit }));
      return;
    }

    const isFirst = !this.getMeta('started');
    if (isFirst) this.setMeta('started', String(now));
    const page = String(payload.page || '/').slice(0, 200);
    this.setMeta('page', page);
    this.setMeta('last_preview', body.slice(0, 200));

    const row = this.addMsg('v', body);
    this.broadcast({ type: 'msg', ...row });

    await this.syncIndex({
      lastMsg: body,
      lastWho: 'v',
      ts: row.ts,
      incUnread: true,
      incCount: true,
    });

    const cid = this.getMeta('cid') || 'unknown';
    const country = this.getMeta('country') || '';
    const vid = this.getMeta('vid') || '';
    const visitorName = this.getMeta('name') || '';
    const visitorContact = this.getMeta('contact') || '';
    const route = this.getMeta('route') || '';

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
      route ? `Topic: ${route}` : '',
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
      threadId ? 'Reply directly in this Topic (or /admin) to respond live.' : 'Reply here (or at behitek.com/admin) to respond live.',
    ].filter((l, i, arr) => l !== '' || (arr[i - 1] ?? '') !== '');

    await tgSendToOwner(this.env, lines.join('\n'), threadId);

    // Optional Rate-Limited Local LLM Assistant Reply
    if (payload.skipAi) return;
    if (this.getMeta('ai_paused') === '1' || route === 'human') return;

    if (wantsHumanHandoff(body)) {
      this.setMeta('ai_paused', '1');
      const handoffRow = this.addMsg('b', ERR_TEXT[lang].handoff);
      this.broadcast({ type: 'msg', ...handoffRow });
      this.broadcast({ type: 'status', aiPaused: true });
      await this.syncIndex({
        lastMsg: handoffRow.body,
        lastWho: 'b',
        ts: handoffRow.ts,
        incCount: true,
        aiPaused: true,
      });
      return;
    }

    if (!isLlmConfigured(this.env)) return;

    // Per-session AI rate limit
    if (countSince('b', now - 60_000) >= AI_PER_MINUTE || countSince('b', now - 86_400_000) >= AI_PER_DAY) {
      return;
    }

    // Global budget + admin toggle + circuit-breaker check
    const analytics = this.env.ANALYTICS.get(this.env.ANALYTICS.idFromName('global'));
    const budgetRes = await analytics
      .fetch('https://analytics/llm/acquire', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ dailyLimit: getLlmDailyLimit(this.env) }),
      })
      .catch(() => null);
    const budget = budgetRes ? await budgetRes.json<{ allowed: boolean }>().catch(() => ({ allowed: false })) : { allowed: false };
    if (!budget.allowed) return;

    this.broadcast({ type: 'typing', active: true });
    const llmRes = await askLocalLlm(this.env, this.history(), lang, visitorName, route);
    this.broadcast({ type: 'typing', active: false });

    await analytics
      .fetch('https://analytics/llm/report', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ok: llmRes.ok }),
      })
      .catch(() => null);

    if (!llmRes.ok || !llmRes.reply) return;

    // Re-check in case Hieu replied manually while LLM was generating
    if (this.getMeta('ai_paused') === '1') return;

    const botRow = this.addMsg('b', llmRes.reply);
    this.broadcast({ type: 'msg', ...botRow });
    await this.syncIndex({
      lastMsg: botRow.body,
      lastWho: 'b',
      ts: botRow.ts,
      incCount: true,
    });
  }

  async webSocketClose(ws: WebSocket, code: number) {
    try {
      ws.close(code === 1005 ? 1000 : code, 'bye');
    } catch {
      // already closed
    }
  }
}
