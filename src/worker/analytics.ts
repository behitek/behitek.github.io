import { DurableObject } from 'cloudflare:workers';
import type { Env } from './env';

export interface TrackEventInput {
  vid: string;
  sid: string;
  type: string;
  path: string;
  label?: string;
  href?: string;
  ref?: string;
  country?: string;
  device?: string;
  lang?: string;
  meta?: string;
}

export class AnalyticsStore extends DurableObject<Env> {
  private sql: SqlStorage;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ts INTEGER NOT NULL,
        day TEXT NOT NULL,
        month TEXT NOT NULL,
        vid TEXT NOT NULL,
        sid TEXT NOT NULL,
        type TEXT NOT NULL,
        path TEXT NOT NULL,
        label TEXT NOT NULL DEFAULT '',
        href TEXT NOT NULL DEFAULT '',
        ref TEXT NOT NULL DEFAULT '',
        country TEXT NOT NULL DEFAULT '',
        device TEXT NOT NULL DEFAULT '',
        lang TEXT NOT NULL DEFAULT 'en',
        meta TEXT NOT NULL DEFAULT ''
      );
      CREATE INDEX IF NOT EXISTS idx_events_day_type ON events(day, type);
      CREATE INDEX IF NOT EXISTS idx_events_month_type ON events(month, type);
      CREATE INDEX IF NOT EXISTS idx_events_vid_ts ON events(vid, ts);
      CREATE INDEX IF NOT EXISTS idx_events_path_day ON events(path, day);
      CREATE TABLE IF NOT EXISTS topic_map (
        thread_id TEXT PRIMARY KEY,
        cid TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS admin_codes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code_hash TEXT NOT NULL,
        token_hash TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        used INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS chat_threads (
        cid TEXT PRIMARY KEY,
        vid TEXT NOT NULL DEFAULT '',
        name TEXT NOT NULL DEFAULT '',
        contact TEXT NOT NULL DEFAULT '',
        lang TEXT NOT NULL DEFAULT 'en',
        country TEXT NOT NULL DEFAULT '',
        page TEXT NOT NULL DEFAULT '/',
        route TEXT NOT NULL DEFAULT '',
        last_msg TEXT NOT NULL DEFAULT '',
        last_who TEXT NOT NULL DEFAULT 'v',
        last_ts INTEGER NOT NULL,
        created_at INTEGER NOT NULL,
        unread INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'open',
        ai_paused INTEGER NOT NULL DEFAULT 0,
        msg_count INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS idx_chat_threads_ts ON chat_threads(last_ts DESC);
      CREATE TABLE IF NOT EXISTS kv_settings (
        k TEXT PRIMARY KEY,
        v TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS llm_usage (
        day TEXT PRIMARY KEY,
        count INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS contact_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ts INTEGER NOT NULL,
        ip TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_contact_log_ts ON contact_log(ts);
    `);
  }

  private getSetting(k: string, fallback = ''): string {
    const r = this.sql.exec<{ v: string }>(`SELECT v FROM kv_settings WHERE k = ?`, k).toArray();
    return r[0]?.v ?? fallback;
  }

  private setSetting(k: string, v: string) {
    this.sql.exec(`INSERT INTO kv_settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v`, k, v);
  }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);

    // 1. Ingest a tracked visitor event
    if (url.pathname === '/track' && req.method === 'POST') {
      const ev = await req.json<TrackEventInput>();
      const ts = Date.now();
      const iso = new Date(ts).toISOString();
      const day = iso.slice(0, 10);
      const month = iso.slice(0, 7);

      this.sql.exec(
        `INSERT INTO events (ts, day, month, vid, sid, type, path, label, href, ref, country, device, lang, meta)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ts,
        day,
        month,
        ev.vid,
        ev.sid,
        ev.type,
        ev.path,
        ev.label || '',
        ev.href || '',
        ev.ref || '',
        ev.country || '',
        ev.device || '',
        ev.lang || 'en',
        ev.meta || '',
      );
      return Response.json({ ok: true });
    }

    // 2. Topic map for Telegram Forum Topics -> ChatRoom cid
    if (url.pathname === '/topic-map' && req.method === 'POST') {
      const { threadId, cid } = await req.json<{ threadId: string; cid: string }>();
      this.sql.exec(
        `INSERT INTO topic_map (thread_id, cid, created_at) VALUES (?, ?, ?)
         ON CONFLICT(thread_id) DO UPDATE SET cid = excluded.cid`,
        threadId,
        cid,
        Date.now(),
      );
      return Response.json({ ok: true });
    }

    if (url.pathname === '/topic-map' && req.method === 'GET') {
      const threadId = url.searchParams.get('threadId') || '';
      const row = this.sql
        .exec<{ cid: string }>(`SELECT cid FROM topic_map WHERE thread_id = ?`, threadId)
        .toArray()[0];
      return Response.json({ cid: row?.cid || null });
    }

    // 3. Compact trail for Live Chat Telegram alert
    if (url.pathname === '/visitor-trail') {
      const vid = url.searchParams.get('vid') || '';
      const rows = this.sql
        .exec<{ path: string }>(
          `SELECT path FROM events WHERE vid = ? AND type = 'pageview' ORDER BY ts DESC LIMIT 8`,
          vid,
        )
        .toArray()
        .reverse();
      return Response.json({ trail: rows.map((r) => r.path) });
    }

    // 4. Full Admin Stats Overview (daily & monthly series + top pages + top clicks + visitors)
    if (url.pathname === '/stats') {
      const now = Date.now();
      const today = new Date(now).toISOString().slice(0, 10);
      const day7 = new Date(now - 6 * 86_400_000).toISOString().slice(0, 10);
      const day30 = new Date(now - 29 * 86_400_000).toISOString().slice(0, 10);
      const currentMonth = today.slice(0, 7);

      const summary = (where: string, ...args: unknown[]) =>
        this.sql
          .exec<{ pageviews: number; visitors: number; sessions: number; clicks: number }>(
            `SELECT
              SUM(CASE WHEN type = 'pageview' THEN 1 ELSE 0 END) AS pageviews,
              COUNT(DISTINCT vid) AS visitors,
              COUNT(DISTINCT sid) AS sessions,
              SUM(CASE WHEN type = 'click' THEN 1 ELSE 0 END) AS clicks
             FROM events ${where}`,
            ...args,
          )
          .one();

      const daily = this.sql
        .exec<{ day: string; pageviews: number; visitors: number; clicks: number }>(
          `SELECT day,
            SUM(CASE WHEN type = 'pageview' THEN 1 ELSE 0 END) AS pageviews,
            COUNT(DISTINCT vid) AS visitors,
            SUM(CASE WHEN type = 'click' THEN 1 ELSE 0 END) AS clicks
           FROM events
           WHERE day >= ?
           GROUP BY day
           ORDER BY day ASC`,
          day30,
        )
        .toArray();

      const monthly = this.sql
        .exec<{ month: string; pageviews: number; visitors: number; clicks: number }>(
          `SELECT month,
            SUM(CASE WHEN type = 'pageview' THEN 1 ELSE 0 END) AS pageviews,
            COUNT(DISTINCT vid) AS visitors,
            SUM(CASE WHEN type = 'click' THEN 1 ELSE 0 END) AS clicks
           FROM events
           GROUP BY month
           ORDER BY month DESC
           LIMIT 12`,
        )
        .toArray()
        .reverse();

      const topPages = this.sql
        .exec<{ path: string; views: number; visitors: number }>(
          `SELECT path, COUNT(*) AS views, COUNT(DISTINCT vid) AS visitors
           FROM events
           WHERE type = 'pageview' AND day >= ?
           GROUP BY path
           ORDER BY views DESC
           LIMIT 25`,
          day30,
        )
        .toArray();

      const topClicks = this.sql
        .exec<{ label: string; href: string; path: string; clicks: number }>(
          `SELECT label, href, path, COUNT(*) AS clicks
           FROM events
           WHERE type = 'click' AND day >= ?
           GROUP BY label, href, path
           ORDER BY clicks DESC
           LIMIT 30`,
          day30,
        )
        .toArray();

      const referrers = this.sql
        .exec<{ ref: string; visits: number }>(
          `SELECT COALESCE(NULLIF(ref, ''), '(direct)') AS ref, COUNT(*) AS visits
           FROM events
           WHERE type = 'pageview' AND day >= ?
           GROUP BY ref
           ORDER BY visits DESC
           LIMIT 15`,
          day30,
        )
        .toArray();

      const countries = this.sql
        .exec<{ country: string; visitors: number }>(
          `SELECT COALESCE(NULLIF(country, ''), 'LOCAL') AS country, COUNT(DISTINCT vid) AS visitors
           FROM events
           WHERE day >= ?
           GROUP BY country
           ORDER BY visitors DESC
           LIMIT 15`,
          day30,
        )
        .toArray();

      const devices = this.sql
        .exec<{ device: string; visitors: number }>(
          `SELECT COALESCE(NULLIF(device, ''), 'unknown') AS device, COUNT(DISTINCT vid) AS visitors
           FROM events
           WHERE day >= ?
           GROUP BY device
           ORDER BY visitors DESC`,
          day30,
        )
        .toArray();

      const recentVisitors = this.sql
        .exec<{
          vid: string;
          last_ts: number;
          country: string;
          device: string;
          lang: string;
          pageviews: number;
          clicks: number;
          last_path: string;
        }>(
          `SELECT
            vid,
            MAX(ts) AS last_ts,
            MAX(country) AS country,
            MAX(device) AS device,
            MAX(lang) AS lang,
            SUM(CASE WHEN type = 'pageview' THEN 1 ELSE 0 END) AS pageviews,
            SUM(CASE WHEN type = 'click' THEN 1 ELSE 0 END) AS clicks,
            (SELECT path FROM events e2 WHERE e2.vid = events.vid ORDER BY e2.ts DESC LIMIT 1) AS last_path
           FROM events
           GROUP BY vid
           ORDER BY last_ts DESC
           LIMIT 40`,
        )
        .toArray();

      return Response.json({
        kpis: {
          today: summary(`WHERE day = ?`, today),
          last7d: summary(`WHERE day >= ?`, day7),
          last30d: summary(`WHERE day >= ?`, day30),
          thisMonth: summary(`WHERE month = ?`, currentMonth),
          allTime: summary(``),
        },
        daily,
        monthly,
        topPages,
        topClicks,
        referrers,
        countries,
        devices,
        recentVisitors,
      });
    }

    // 5. Individual Visitor Activity Timeline (every page visited + every click)
    if (url.pathname === '/visitor') {
      const vid = url.searchParams.get('vid') || '';
      const events = this.sql
        .exec<{
          id: number;
          ts: number;
          type: string;
          path: string;
          label: string;
          href: string;
          ref: string;
          country: string;
          device: string;
          lang: string;
        }>(
          `SELECT id, ts, type, path, label, href, ref, country, device, lang
           FROM events
           WHERE vid = ?
           ORDER BY ts DESC
           LIMIT 150`,
          vid,
        )
        .toArray();
      return Response.json({ vid, events });
    }

    // 6. Passwordless Admin OTP / Magic Link storage (rate-limited, 10-min TTL, single-use)
    if (url.pathname === '/admin-code/create' && req.method === 'POST') {
      const now = Date.now();
      const recent = this.sql
        .exec<{ n: number }>(`SELECT COUNT(*) AS n FROM admin_codes WHERE created_at > ?`, now - 30_000)
        .one().n;
      if (recent > 0) return Response.json({ ok: false, error: 'rate_limited' }, { status: 429 });

      const { codeHash, tokenHash } = await req.json<{ codeHash: string; tokenHash: string }>();
      this.sql.exec(`DELETE FROM admin_codes WHERE expires_at < ? OR used = 1`, now);
      this.sql.exec(
        `INSERT INTO admin_codes (code_hash, token_hash, created_at, expires_at, used) VALUES (?, ?, ?, ?, 0)`,
        codeHash,
        tokenHash,
        now,
        now + 10 * 60_000,
      );
      return Response.json({ ok: true });
    }

    if (url.pathname === '/admin-code/verify' && req.method === 'POST') {
      const now = Date.now();
      const { codeHash, tokenHash } = await req.json<{ codeHash?: string; tokenHash?: string }>();
      let row: { id: number } | undefined;
      if (tokenHash) {
        row = this.sql
          .exec<{ id: number }>(
            `SELECT id FROM admin_codes WHERE token_hash = ? AND used = 0 AND expires_at > ? LIMIT 1`,
            tokenHash,
            now,
          )
          .toArray()[0];
      } else if (codeHash) {
        row = this.sql
          .exec<{ id: number }>(
            `SELECT id FROM admin_codes WHERE code_hash = ? AND used = 0 AND expires_at > ? LIMIT 1`,
            codeHash,
            now,
          )
          .toArray()[0];
      }
      if (!row) return Response.json({ ok: false });
      this.sql.exec(`UPDATE admin_codes SET used = 1 WHERE id = ?`, row.id);
      return Response.json({ ok: true });
    }

    // 7. Chat Threads Registry (for /admin Live Chat Management)
    if (url.pathname === '/chat-index/upsert' && req.method === 'POST') {
      const b = await req.json<{
        cid: string;
        vid?: string;
        name?: string;
        contact?: string;
        lang?: string;
        country?: string;
        page?: string;
        route?: string;
        lastMsg?: string;
        lastWho?: string;
        ts?: number;
        incUnread?: boolean;
        resetUnread?: boolean;
        incCount?: boolean;
        aiPaused?: boolean;
        status?: string;
      }>();
      const cid = String(b.cid || '').trim();
      if (!cid) return Response.json({ ok: false }, { status: 400 });
      const now = b.ts || Date.now();
      const existing = this.sql
        .exec<{
          vid: string;
          name: string;
          contact: string;
          lang: string;
          country: string;
          page: string;
          route: string;
          last_msg: string;
          last_who: string;
          last_ts: number;
          created_at: number;
          unread: number;
          status: string;
          ai_paused: number;
          msg_count: number;
        }>(`SELECT * FROM chat_threads WHERE cid = ?`, cid)
        .toArray()[0];

      const vid = b.vid !== undefined && b.vid !== '' ? b.vid.slice(0, 60) : existing?.vid || '';
      const name = b.name !== undefined && b.name !== '' ? b.name.slice(0, 80) : existing?.name || '';
      const contact = b.contact !== undefined && b.contact !== '' ? b.contact.slice(0, 120) : existing?.contact || '';
      const lang = b.lang === 'vi' ? 'vi' : b.lang === 'en' ? 'en' : existing?.lang || 'en';
      const country = b.country !== undefined && b.country !== '' ? b.country.slice(0, 12) : existing?.country || '';
      const page = b.page !== undefined && b.page !== '' ? b.page.slice(0, 200) : existing?.page || '/';
      const route = b.route !== undefined && b.route !== '' ? b.route.slice(0, 40) : existing?.route || '';
      const lastMsg = b.lastMsg !== undefined ? b.lastMsg.slice(0, 240) : existing?.last_msg || '';
      const lastWho = b.lastWho || existing?.last_who || 'v';
      const lastTs = b.lastMsg !== undefined ? now : existing?.last_ts || now;
      const createdAt = existing?.created_at || now;
      let unread = existing?.unread || 0;
      if (b.resetUnread) unread = 0;
      else if (b.incUnread) unread += 1;
      const msgCount = (existing?.msg_count || 0) + (b.incCount ? 1 : 0);
      const aiPaused = b.aiPaused !== undefined ? (b.aiPaused ? 1 : 0) : existing?.ai_paused || 0;
      // Re-open automatically if visitor sends a new message on a resolved thread
      const status =
        b.status === 'resolved' || b.status === 'open'
          ? b.status
          : b.incUnread
            ? 'open'
            : existing?.status || 'open';

      this.sql.exec(
        `INSERT INTO chat_threads
          (cid, vid, name, contact, lang, country, page, route, last_msg, last_who, last_ts, created_at, unread, status, ai_paused, msg_count)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(cid) DO UPDATE SET
          vid = excluded.vid,
          name = excluded.name,
          contact = excluded.contact,
          lang = excluded.lang,
          country = excluded.country,
          page = excluded.page,
          route = excluded.route,
          last_msg = excluded.last_msg,
          last_who = excluded.last_who,
          last_ts = excluded.last_ts,
          unread = excluded.unread,
          status = excluded.status,
          ai_paused = excluded.ai_paused,
          msg_count = excluded.msg_count`,
        cid,
        vid,
        name,
        contact,
        lang,
        country,
        page,
        route,
        lastMsg,
        lastWho,
        lastTs,
        createdAt,
        unread,
        status,
        aiPaused,
        msgCount,
      );
      return Response.json({ ok: true });
    }

    if (url.pathname === '/chat-index/list') {
      const threads = this.sql
        .exec<{
          cid: string;
          vid: string;
          name: string;
          contact: string;
          lang: string;
          country: string;
          page: string;
          route: string;
          last_msg: string;
          last_who: string;
          last_ts: number;
          created_at: number;
          unread: number;
          status: string;
          ai_paused: number;
          msg_count: number;
        }>(`SELECT * FROM chat_threads ORDER BY last_ts DESC LIMIT 120`)
        .toArray();
      const totalUnread = threads.reduce((acc, t) => acc + (t.unread || 0), 0);
      const today = new Date().toISOString().slice(0, 10);
      const usedToday =
        this.sql.exec<{ count: number }>(`SELECT count FROM llm_usage WHERE day = ?`, today).toArray()[0]?.count || 0;
      const enabled = this.getSetting('llm_enabled', '1') !== '0';
      const cooldownUntil = Number(this.getSetting('llm_cooldown_until', '0')) || 0;
      const failCount = Number(this.getSetting('llm_fail_count', '0')) || 0;
      return Response.json({
        threads,
        totalUnread,
        llm: {
          enabled,
          usedToday,
          cooldownUntil: cooldownUntil > Date.now() ? cooldownUntil : 0,
          failCount,
        },
      });
    }

    if (url.pathname === '/chat-index/read' && req.method === 'POST') {
      const { cid } = await req.json<{ cid: string }>();
      if (cid) this.sql.exec(`UPDATE chat_threads SET unread = 0 WHERE cid = ?`, cid);
      return Response.json({ ok: true });
    }

    if (url.pathname === '/chat-index/control' && req.method === 'POST') {
      const { cid, status, aiPaused, remove } = await req.json<{
        cid: string;
        status?: string;
        aiPaused?: boolean;
        remove?: boolean;
      }>();
      if (!cid) return Response.json({ ok: false }, { status: 400 });
      if (remove) {
        this.sql.exec(`DELETE FROM chat_threads WHERE cid = ?`, cid);
        return Response.json({ ok: true });
      }
      if (status === 'open' || status === 'resolved') {
        this.sql.exec(`UPDATE chat_threads SET status = ?, unread = CASE WHEN ? = 'resolved' THEN 0 ELSE unread END WHERE cid = ?`, status, status, cid);
      }
      if (aiPaused !== undefined) {
        this.sql.exec(`UPDATE chat_threads SET ai_paused = ? WHERE cid = ?`, aiPaused ? 1 : 0, cid);
      }
      return Response.json({ ok: true });
    }

    // 7b. Contact form per-IP rate limit (max 5 submissions/hour)
    if (url.pathname === '/contact/rate' && req.method === 'POST') {
      const { ip } = await req.json<{ ip: string }>();
      const key = String(ip || 'unknown').slice(0, 60);
      const now = Date.now();
      this.sql.exec(`DELETE FROM contact_log WHERE ts < ?`, now - 86_400_000);
      const recent = this.sql
        .exec<{ n: number }>(`SELECT COUNT(*) AS n FROM contact_log WHERE ip = ? AND ts > ?`, key, now - 3_600_000)
        .one().n;
      if (recent >= 5) return Response.json({ allowed: false });
      this.sql.exec(`INSERT INTO contact_log (ts, ip) VALUES (?, ?)`, now, key);
      return Response.json({ allowed: true });
    }

    // 8. Global Optional Local LLM Budget, Toggle & Circuit Breaker
    if (url.pathname === '/llm/acquire' && req.method === 'POST') {
      const { dailyLimit = 120 } = await req.json<{ dailyLimit?: number }>().catch(() => ({ dailyLimit: 120 }));
      if (this.getSetting('llm_enabled', '1') === '0') {
        return Response.json({ allowed: false, reason: 'disabled' });
      }
      const now = Date.now();
      const cooldownUntil = Number(this.getSetting('llm_cooldown_until', '0')) || 0;
      if (cooldownUntil > now) {
        return Response.json({ allowed: false, reason: 'cooldown', cooldownUntil });
      }
      const today = new Date(now).toISOString().slice(0, 10);
      const used =
        this.sql.exec<{ count: number }>(`SELECT count FROM llm_usage WHERE day = ?`, today).toArray()[0]?.count || 0;
      if (used >= dailyLimit) {
        return Response.json({ allowed: false, reason: 'daily_limit', usedToday: used, dailyLimit });
      }
      this.sql.exec(
        `INSERT INTO llm_usage (day, count) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET count = count + 1`,
        today,
      );
      return Response.json({ allowed: true, usedToday: used + 1, dailyLimit });
    }

    if (url.pathname === '/llm/report' && req.method === 'POST') {
      const { ok } = await req.json<{ ok: boolean }>();
      if (ok) {
        this.setSetting('llm_fail_count', '0');
        this.setSetting('llm_cooldown_until', '0');
      } else {
        const fails = (Number(this.getSetting('llm_fail_count', '0')) || 0) + 1;
        this.setSetting('llm_fail_count', String(fails));
        if (fails >= 2) {
          this.setSetting('llm_cooldown_until', String(Date.now() + 60_000));
        }
      }
      return Response.json({ ok: true });
    }

    if (url.pathname === '/llm/config' && req.method === 'POST') {
      const { enabled } = await req.json<{ enabled: boolean }>();
      this.setSetting('llm_enabled', enabled ? '1' : '0');
      if (enabled) {
        this.setSetting('llm_fail_count', '0');
        this.setSetting('llm_cooldown_until', '0');
      }
      return Response.json({ ok: true, enabled });
    }

    return new Response('not found', { status: 404 });
  }
}
