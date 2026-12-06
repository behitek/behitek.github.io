// Website "judge": runs a fixed set of checks against a public URL and returns
// verdicts in online-judge style (AC = passed, WA = needs fixing, TLE = too slow).
// Runtime-agnostic: works in Cloudflare Workers and Node 22 (global fetch).

export type Verdict = 'AC' | 'WA' | 'TLE' | 'SKIP';

export interface CheckResult {
  id: string;
  name: string;
  verdict: Verdict;
  detail: string;
  fix?: string;
  ms?: number;
}

export interface AuditReport {
  url: string;
  host: string;
  status: number;
  checkedAt: string;
  ttfbMs: number;
  totalMs: number;
  htmlBytes: number;
  passed: number;
  total: number;
  checks: CheckResult[];
}

export class AuditInputError extends Error {}

const MAX_HTML = 1_500_000;
const UA =
  'Mozilla/5.0 (compatible; BehitekSiteJudge/1.0; +https://behitek.com/#cham-website)';

export function normalizeTarget(raw: string): URL {
  let s = (raw || '').trim();
  if (!s) throw new AuditInputError('Hãy nhập tên miền, ví dụ: yourcompany.com');
  if (s.length > 300) throw new AuditInputError('Địa chỉ quá dài.');
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    throw new AuditInputError('Địa chỉ không hợp lệ. Ví dụ đúng: yourcompany.com');
  }
  assertPublicHost(u);
  u.hash = '';
  return u;
}

function assertPublicHost(u: URL) {
  if (u.protocol !== 'https:' && u.protocol !== 'http:')
    throw new AuditInputError('Chỉ hỗ trợ địa chỉ http hoặc https.');
  if (u.username || u.password) throw new AuditInputError('Địa chỉ không được chứa mật khẩu.');
  if (u.port && u.port !== '80' && u.port !== '443')
    throw new AuditInputError('Chỉ kiểm tra website chạy ở cổng mặc định.');
  const h = u.hostname.toLowerCase();
  const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h.includes(':') || h.startsWith('[');
  if (
    isIp ||
    !h.includes('.') ||
    h === 'localhost' ||
    /\.(local|localhost|internal|lan|home|corp|test|invalid)$/.test(h)
  )
    throw new AuditInputError('Hãy nhập tên miền công khai, không phải địa chỉ IP hay mạng nội bộ.');
}

async function timedFetch(url: string, opts: RequestInit = {}, timeoutMs = 9000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...opts,
      signal: ctrl.signal,
      headers: { 'user-agent': UA, accept: 'text/html,*/*;q=0.8', ...(opts.headers || {}) },
    });
  } finally {
    clearTimeout(t);
  }
}

/** Follows up to 5 redirects by hand so every hop is checked to be a public host. */
async function fetchFollow(start: URL) {
  let current = start;
  const hops: string[] = [];
  for (let i = 0; i < 6; i++) {
    const t0 = Date.now();
    const res = await timedFetch(current.toString(), { redirect: 'manual' });
    const ttfb = Date.now() - t0;
    const loc = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && loc) {
      hops.push(current.toString());
      const next = new URL(loc, current);
      assertPublicHost(next);
      current = next;
      await res.body?.cancel();
      continue;
    }
    return { res, url: current, ttfb, hops, t0 };
  }
  throw new AuditInputError('Website chuyển hướng quá nhiều lần.');
}

async function readCapped(res: Response): Promise<string> {
  if (!res.body) return '';
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.byteLength;
    if (size > MAX_HTML) {
      await reader.cancel();
      break;
    }
  }
  const all = new Uint8Array(size);
  let off = 0;
  for (const c of chunks) {
    all.set(c.subarray(0, Math.min(c.byteLength, size - off)), off);
    off += c.byteLength;
    if (off >= size) break;
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(all);
}

const attr = (tag: string, name: string) => {
  const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return m ? (m[2] ?? m[3] ?? m[4] ?? '').trim() : null;
};

function metaContent(html: string, key: string): string | null {
  const re = /<meta\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const tag = m[0];
    const n = (attr(tag, 'name') || attr(tag, 'property') || '').toLowerCase();
    if (n === key) return attr(tag, 'content');
  }
  return null;
}

const decode = (s: string) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();

const kb = (b: number) => `${Math.round(b / 1024)} KB`;

async function probe(url: string): Promise<{ ok: boolean; status: number; text: string }> {
  try {
    const r = await timedFetch(url, { redirect: 'follow' }, 5000);
    const text = r.ok ? (await r.text()).slice(0, 20000) : '';
    return { ok: r.ok, status: r.status, text };
  } catch {
    return { ok: false, status: 0, text: '' };
  }
}

/** Fetches a public page with the same guards as the judge (public host, re-checked redirects, size cap). */
export async function fetchPage(raw: string): Promise<{ url: URL; html: string; status: number }> {
  const target = normalizeTarget(raw);
  let fetched;
  try {
    fetched = await fetchFollow(target);
  } catch (e) {
    if (e instanceof AuditInputError) throw e;
    throw new AuditInputError('Không kết nối được tới website này trong 9 giây.');
  }
  const html = await readCapped(fetched.res);
  return { url: fetched.url, html, status: fetched.res.status };
}

export async function auditSite(raw: string): Promise<AuditReport> {
  const target = normalizeTarget(raw);
  let fetched;
  try {
    fetched = await fetchFollow(target);
  } catch (e) {
    if (e instanceof AuditInputError) throw e;
    throw new AuditInputError(
      'Không kết nối được tới website này trong 9 giây. Kiểm tra lại tên miền hoặc thử lại sau.',
    );
  }
  const { res, url: finalUrl, ttfb, t0 } = fetched;
  const html = await readCapped(res);
  const totalMs = Date.now() - t0;
  const htmlBytes = new TextEncoder().encode(html).byteLength;
  const origin = finalUrl.origin;
  const httpUrl = `http://${finalUrl.host}/`;

  const [robots, sitemap, favicon, httpRedirect] = await Promise.all([
    probe(`${origin}/robots.txt`),
    probe(`${origin}/sitemap.xml`),
    probe(`${origin}/favicon.ico`),
    timedFetch(httpUrl, { redirect: 'manual' }, 5000)
      .then((r) => {
        r.body?.cancel();
        return r.headers.get('location') || '';
      })
      .catch(() => ''),
  ]);

  const checks: CheckResult[] = [];
  const add = (c: CheckResult) => checks.push(c);
  const head = html.slice(0, 200_000);

  // 1. Server answers
  add(
    res.ok
      ? { id: 'status', name: 'Máy chủ trả lời', verdict: 'AC', detail: `HTTP ${res.status}` }
      : {
          id: 'status',
          name: 'Máy chủ trả lời',
          verdict: 'WA',
          detail: `HTTP ${res.status}: khách truy cập sẽ thấy trang lỗi.`,
          fix: 'Kiểm tra cấu hình máy chủ hoặc trang chủ đang trả về lỗi.',
        },
  );

  // 2. HTTPS
  const httpsOk = finalUrl.protocol === 'https:';
  const redirectsToHttps = /^https:/i.test(httpRedirect);
  add(
    httpsOk && redirectsToHttps
      ? { id: 'https', name: 'Kết nối bảo mật HTTPS', verdict: 'AC', detail: 'Có HTTPS và tự chuyển từ http sang https.' }
      : {
          id: 'https',
          name: 'Kết nối bảo mật HTTPS',
          verdict: 'WA',
          detail: httpsOk
            ? 'Có HTTPS nhưng bản http:// không tự chuyển sang https://.'
            : 'Website chưa chạy HTTPS: trình duyệt hiện cảnh báo "Không bảo mật".',
          fix: 'Bật chứng chỉ SSL miễn phí và chuyển hướng toàn bộ http sang https.',
        },
  );

  // 3. Server response time
  add(
    ttfb <= 800
      ? { id: 'ttfb', name: 'Thời gian máy chủ phản hồi', verdict: 'AC', detail: `${ttfb} ms`, ms: ttfb }
      : {
          id: 'ttfb',
          name: 'Thời gian máy chủ phản hồi',
          verdict: 'TLE',
          detail: `${ttfb} ms: vượt mức 800 ms. Khách trên 4G sẽ chờ trước khi thấy gì.`,
          fix: 'Bật cache trang, đặt CDN phía trước, hoặc chuyển sang hosting gần Việt Nam hơn.',
          ms: ttfb,
        },
  );

  // 4. HTML weight
  add(
    htmlBytes <= 250_000
      ? { id: 'weight', name: 'Dung lượng HTML trang chủ', verdict: 'AC', detail: kb(htmlBytes) }
      : {
          id: 'weight',
          name: 'Dung lượng HTML trang chủ',
          verdict: 'TLE',
          detail: `${kb(htmlBytes)}: nặng gấp ${Math.round(htmlBytes / 100_000)} lần một trang gọn.`,
          fix: 'Bỏ bớt mã nhúng, CSS/JS viết thẳng vào trang và nội dung ẩn không dùng.',
        },
  );

  // 5. Title
  const titleRaw = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const title = titleRaw ? decode(titleRaw) : '';
  add(
    title.length >= 10 && title.length <= 70
      ? { id: 'title', name: 'Tiêu đề trang (Google)', verdict: 'AC', detail: `"${title}"` }
      : {
          id: 'title',
          name: 'Tiêu đề trang (Google)',
          verdict: 'WA',
          detail: title
            ? `"${title.slice(0, 90)}" (${title.length} ký tự, nên 10–70).`
            : 'Không có thẻ <title>: Google sẽ tự đặt tiêu đề cho bạn.',
          fix: 'Viết tiêu đề 50–60 ký tự gồm tên thương hiệu và dịch vụ chính.',
        },
  );

  // 6. Meta description
  const desc = decode(metaContent(head, 'description') || '');
  add(
    desc.length >= 50 && desc.length <= 170
      ? { id: 'desc', name: 'Mô tả trên kết quả tìm kiếm', verdict: 'AC', detail: `${desc.length} ký tự` }
      : {
          id: 'desc',
          name: 'Mô tả trên kết quả tìm kiếm',
          verdict: 'WA',
          detail: desc ? `Mô tả dài ${desc.length} ký tự (nên 50–170).` : 'Chưa có meta description.',
          fix: 'Viết 1–2 câu nói rõ bạn bán gì, cho ai, ở đâu.',
        },
  );

  // 7. Mobile viewport
  const viewport = metaContent(head, 'viewport') || '';
  add(
    /width\s*=\s*device-width/i.test(viewport)
      ? { id: 'mobile', name: 'Hiển thị trên điện thoại', verdict: 'AC', detail: 'Có khai báo viewport cho di động.' }
      : {
          id: 'mobile',
          name: 'Hiển thị trên điện thoại',
          verdict: 'WA',
          detail: 'Thiếu thẻ viewport: trên điện thoại trang sẽ bị thu nhỏ như bản máy tính.',
          fix: 'Thêm <meta name="viewport" content="width=device-width, initial-scale=1"> và kiểm tra giao diện di động.',
        },
  );

  // 8. Share preview (Facebook / Zalo)
  const ogImage = metaContent(head, 'og:image');
  const ogTitle = metaContent(head, 'og:title');
  add(
    ogImage && ogTitle
      ? { id: 'og', name: 'Ảnh xem trước khi chia sẻ Zalo/Facebook', verdict: 'AC', detail: 'Có og:title và og:image.' }
      : {
          id: 'og',
          name: 'Ảnh xem trước khi chia sẻ Zalo/Facebook',
          verdict: 'WA',
          detail: `Thiếu ${[!ogTitle && 'og:title', !ogImage && 'og:image'].filter(Boolean).join(' và ')}: link gửi qua Zalo sẽ hiện trống.`,
          fix: 'Thêm thẻ Open Graph với ảnh 1200×630 cho trang chủ và từng sản phẩm.',
        },
  );

  // 9. Structured data
  const ld = /<script[^>]+type\s*=\s*["']application\/ld\+json["']/i.test(html);
  add(
    ld
      ? { id: 'schema', name: 'Dữ liệu cấu trúc cho Google', verdict: 'AC', detail: 'Có JSON-LD.' }
      : {
          id: 'schema',
          name: 'Dữ liệu cấu trúc cho Google',
          verdict: 'WA',
          detail: 'Chưa có JSON-LD: Google không hiện địa chỉ, giờ mở cửa, đánh giá sao.',
          fix: 'Thêm schema Organization/LocalBusiness/Product phù hợp ngành.',
        },
  );

  // 10. Quick contact channel
  const contact =
    /zalo\.me|chat\.zalo|zalo-chat-widget|m\.me\/|messenger|fb-customerchat|tel:|tawk\.to|crisp\.chat|tidio|subiz|chatwoot|livechat/i.test(
      html,
    );
  add(
    contact
      ? { id: 'contact', name: 'Kênh liên hệ nhanh (Zalo, gọi, chat)', verdict: 'AC', detail: 'Có nút Zalo, gọi điện hoặc chat.' }
      : {
          id: 'contact',
          name: 'Kênh liên hệ nhanh (Zalo, gọi, chat)',
          verdict: 'WA',
          detail: 'Không thấy nút Zalo, gọi điện hay chat trên trang chủ.',
          fix: 'Thêm nút Zalo và số điện thoại bấm được ở góc màn hình di động.',
        },
  );

  // 11. Analytics
  const analytics = /googletagmanager|gtag\(|google-analytics|fbq\(|connect\.facebook\.net|cloudflareinsights|clarity\.ms|plausible|umami|matomo/i.test(
    html,
  );
  add(
    analytics
      ? { id: 'analytics', name: 'Đo lường khách truy cập', verdict: 'AC', detail: 'Có công cụ đo lường.' }
      : {
          id: 'analytics',
          name: 'Đo lường khách truy cập',
          verdict: 'WA',
          detail: 'Không thấy công cụ đo lường: bạn không biết khách đến từ đâu và rời đi ở đâu.',
          fix: 'Cài GA4 hoặc Cloudflare Web Analytics, đặt mục tiêu cho nút liên hệ và đơn hàng.',
        },
  );

  // 12. robots.txt + sitemap
  const robotsOk = robots.ok && /user-agent|sitemap|disallow|allow/i.test(robots.text);
  const sitemapOk = (sitemap.ok && /<(urlset|sitemapindex)/i.test(sitemap.text)) || /^\s*sitemap:/im.test(robots.text);
  add(
    robotsOk && sitemapOk
      ? { id: 'crawl', name: 'robots.txt và sitemap', verdict: 'AC', detail: 'Google tìm được danh sách trang của bạn.' }
      : {
          id: 'crawl',
          name: 'robots.txt và sitemap',
          verdict: 'WA',
          detail: `Thiếu ${[!robotsOk && 'robots.txt', !sitemapOk && 'sitemap.xml'].filter(Boolean).join(' và ')}.`,
          fix: 'Tạo sitemap tự động và khai báo trong robots.txt, gửi lên Google Search Console.',
        },
  );

  // 13. Image alt text
  const imgs = head.match(/<img\b[^>]*>/gi) || [];
  const noAlt = imgs.filter((t) => attr(t, 'alt') === null).length;
  add(
    imgs.length === 0 || noAlt === 0
      ? { id: 'alt', name: 'Mô tả ảnh (alt)', verdict: 'AC', detail: imgs.length ? `${imgs.length} ảnh đều có alt.` : 'Không có ảnh trong HTML.' }
      : {
          id: 'alt',
          name: 'Mô tả ảnh (alt)',
          verdict: 'WA',
          detail: `${noAlt}/${imgs.length} ảnh thiếu alt: Google Hình ảnh và người dùng trình đọc màn hình bỏ qua chúng.`,
          fix: 'Thêm alt mô tả sản phẩm cho từng ảnh.',
        },
  );

  // 14. Language declared
  const lang = html.match(/<html\b[^>]*\blang\s*=\s*["']?([a-zA-Z-]+)/i)?.[1];
  add(
    lang
      ? { id: 'lang', name: 'Khai báo ngôn ngữ trang', verdict: 'AC', detail: `lang="${lang}"` }
      : {
          id: 'lang',
          name: 'Khai báo ngôn ngữ trang',
          verdict: 'WA',
          detail: 'Thẻ <html> chưa có lang: trình duyệt có thể đề nghị dịch nhầm trang.',
          fix: 'Đặt <html lang="vi">.',
        },
  );

  // 15. Favicon
  const iconLink = /<link[^>]+rel\s*=\s*["'][^"']*icon[^"']*["']/i.test(head);
  add(
    iconLink || favicon.ok
      ? { id: 'favicon', name: 'Biểu tượng trên tab trình duyệt', verdict: 'AC', detail: 'Có favicon.' }
      : {
          id: 'favicon',
          name: 'Biểu tượng trên tab trình duyệt',
          verdict: 'WA',
          detail: 'Không có favicon: tab và kết quả Google hiện biểu tượng mặc định.',
          fix: 'Thêm favicon SVG/PNG từ logo.',
        },
  );

  // 16. HSTS
  const hsts = res.headers.get('strict-transport-security');
  add(
    hsts
      ? { id: 'hsts', name: 'Bảo mật tiêu đề HTTP (HSTS)', verdict: 'AC', detail: 'Có Strict-Transport-Security.' }
      : {
          id: 'hsts',
          name: 'Bảo mật tiêu đề HTTP (HSTS)',
          verdict: 'WA',
          detail: 'Thiếu HSTS: trình duyệt vẫn có thể mở bản http không mã hoá.',
          fix: 'Bật HSTS ở máy chủ hoặc Cloudflare (SSL/TLS → Edge Certificates).',
        },
  );

  const passed = checks.filter((c) => c.verdict === 'AC').length;
  return {
    url: finalUrl.toString(),
    host: finalUrl.hostname,
    status: res.status,
    checkedAt: new Date().toISOString(),
    ttfbMs: ttfb,
    totalMs,
    htmlBytes,
    passed,
    total: checks.length,
    checks,
  };
}
