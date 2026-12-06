// "Peel your real site": a screenshot of the visitor's website, taken with Browser Run after a
// Turnstile-verified proposal request. The hero turns it into 3D layers; the owner gets it on Telegram.
//
// Workers Free limits (developers.cloudflare.com/browser-run/limits/): 10 browser-minutes a day,
// 3 concurrent browsers, 1 new browser every 20 s. Hence: signed URLs only, a per-IP limit,
// a 7-day cache per host, and the browser is always closed.
import puppeteer from '@cloudflare/puppeteer';
import { normalizeTarget } from './audit';
import { tgPhotoToOwner } from '../chat/notify';
import type { Env } from '../env';

const TTL_SIGN = 10 * 60; // signed URL valid 10 minutes
const TTL_CACHE = 7 * 24 * 60 * 60;
const W = 1280;
const H = 800;
const MAX_H = 1600;

const enc = new TextEncoder();
const key = (secret: string) =>
  crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
const msg = (host: string, cid: string, exp: number) => enc.encode(`snap|${host}|${cid}|${exp}`);
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (s: string) => new Uint8Array((s.match(/../g) || []).map((x) => parseInt(x, 16)));

/** Signed, short-lived URL for one host. Returns null when signing isn't configured. */
export async function snapshotUrl(env: Env, host: string, cid: string): Promise<string | null> {
  if (!env.TG_SECRET || !env.BROWSER) return null;
  const exp = Math.floor(Date.now() / 1000) + TTL_SIGN;
  const sig = hex(await crypto.subtle.sign('HMAC', await key(env.TG_SECRET), msg(host, cid, exp)));
  const q = new URLSearchParams({ host, cid, exp: String(exp), sig });
  return `/api/snapshot?${q}`;
}

const isPublic = (u: string) => {
  try {
    normalizeTarget(u);
    return true;
  } catch {
    return false;
  }
};

const jsonErr = (error: string, status: number) =>
  new Response(JSON.stringify({ error }), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'x-robots-tag': 'noindex' },
  });

export async function handleSnapshot(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  if (req.method !== 'GET') return jsonErr('Chỉ hỗ trợ GET.', 405);
  if (!env.TG_SECRET || !env.BROWSER) return jsonErr('Chưa bật ảnh chụp.', 503);
  const p = new URL(req.url).searchParams;
  const host = (p.get('host') || '').toLowerCase();
  const cid = p.get('cid') || '';
  const exp = Number(p.get('exp') || 0);
  const sig = p.get('sig') || '';
  if (!host || !/^[A-Za-z0-9_-]{16,40}$/.test(cid) || !/^[0-9a-f]{64}$/.test(sig)) return jsonErr('Liên kết không hợp lệ.', 400);
  if (exp < Date.now() / 1000) return jsonErr('Liên kết đã hết hạn.', 410);
  const ok = await crypto.subtle.verify('HMAC', await key(env.TG_SECRET), unhex(sig), msg(host, cid, exp));
  if (!ok) return jsonErr('Chữ ký không hợp lệ.', 403);
  let target: URL;
  try {
    target = normalizeTarget(host);
  } catch {
    return jsonErr('Tên miền không hợp lệ.', 400);
  }

  const cacheKey = new Request(`https://snap-cache.behitek.com/${encodeURIComponent(target.hostname)}`);
  const hit = await caches.default.match(cacheKey);
  if (hit) return new Response(hit.body, hit);

  const ip = req.headers.get('cf-connecting-ip') || 'unknown';
  if (env.SNAP_LIMIT && !(await env.SNAP_LIMIT.limit({ key: ip })).success) return jsonErr('Thử lại sau ít phút.', 429);

  let jpeg: Uint8Array<ArrayBuffer>;
  try {
    jpeg = await capture(env, target.toString());
  } catch (e) {
    console.error('snapshot failed', host, e);
    return jsonErr('Không chụp được website này.', 502);
  }

  const res = new Response(jpeg, {
    headers: {
      'content-type': 'image/jpeg',
      'cache-control': `public, max-age=${TTL_CACHE}`,
      'x-robots-tag': 'noindex',
    },
  });
  ctx.waitUntil(caches.default.put(cacheKey, res.clone()));
  // First capture of this host (cache miss): show the owner what the visitor's site looked like.
  ctx.waitUntil(tgPhotoToOwner(env, jpeg, `Ảnh chụp ${target.hostname} lúc gửi yêu cầu #c${cid}`));
  return res;
}

async function capture(env: Env, url: string): Promise<Uint8Array<ArrayBuffer>> {
  const browser = await puppeteer.launch(env.BROWSER!);
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
    // Never let the page navigate (or redirect) to a non-public host.
    await page.setRequestInterception(true);
    page.on('request', (r) => {
      if (r.isNavigationRequest() && !isPublic(r.url())) r.abort();
      else r.continue();
    });
    try {
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 15000 });
    } catch (e) {
      // Slow sites: keep whatever rendered within the time budget, unless nothing loaded at all.
      if (page.url() === 'about:blank') throw e;
    }
    if (!isPublic(page.url())) throw new Error('redirected to a non-public host');
    await new Promise((r) => setTimeout(r, 500));
    const docH = await page.evaluate(() => document.documentElement.scrollHeight).catch(() => H);
    const height = Math.max(H, Math.min(MAX_H, Number(docH) || H));
    const shot = await page.screenshot({
      type: 'jpeg',
      quality: 70,
      clip: { x: 0, y: 0, width: W, height },
      captureBeyondViewport: true,
    });
    return new Uint8Array(shot as Uint8Array); // copy into a plain ArrayBuffer
  } finally {
    await browser.close().catch(() => {});
  }
}
