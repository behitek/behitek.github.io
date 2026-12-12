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
    `);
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

    return new Response('not found', { status: 404 });
  }
}
