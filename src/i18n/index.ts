// i18n: Vietnamese is the default locale and lives at the root (/projects); English lives under /en (/en/projects).
// Pages are thin wrappers in src/pages and src/pages/en around shared views in src/views, which read the locale from
// the URL with getLang(Astro.url). Copy lives next to the markup that uses it, as `const t = { vi: {...}, en: {...} }[lang]`.
// Client scripts are bundled once for both locales, so they pick their strings from document.documentElement.lang.

export type Lang = 'vi' | 'en';
export const LANGS: Lang[] = ['vi', 'en'];
export const DEFAULT_LANG: Lang = 'vi';

/** BCP 47 tags for Intl, og:locale and hreflang. */
export const LOCALE: Record<Lang, string> = { vi: 'vi-VN', en: 'en-US' };
export const OG_LOCALE: Record<Lang, string> = { vi: 'vi_VN', en: 'en_US' };

const EN_PREFIX = /^\/en(?=\/|$|#|\?)/;

export const getLang = (url: URL | string): Lang =>
  EN_PREFIX.test(typeof url === 'string' ? url : url.pathname) ? 'en' : 'vi';

/** A path with any /en prefix removed: '/en/projects' → '/projects', '/en' → '/'. */
export function stripLocale(path: string): string {
  if (!EN_PREFIX.test(path)) return path;
  const rest = path.replace(EN_PREFIX, '');
  return rest === '' || rest.startsWith('#') || rest.startsWith('?') ? `/${rest}` : rest;
}

// Root-level files that exist once for both locales.
const SHARED = /^\/(rss\.xml|sitemap|images\/|favicon|og\.png|api\/|_astro\/)/;

/**
 * Localize an internal link. lp('/projects', 'en') → '/en/projects', lp('/#proposal', 'en') → '/en/#proposal',
 * lp('/', 'en') → '/en/'. Anchors ('#x'), external URLs, mailto:, tel: and shared files (/rss.xml, /images/…) pass
 * through unchanged.
 */
export function lp(path: string, lang: Lang): string {
  if (!path.startsWith('/') || path.startsWith('//') || SHARED.test(path)) return path;
  const base = stripLocale(path);
  if (lang === 'vi') return base;
  return `/en${base}`;
}

/** The same page in the other locale, for the language switcher and hreflang. */
export const altPath = (pathname: string, to: Lang) => lp(stripLocale(pathname), to);

export const fmtDate = (d: Date, lang: Lang) =>
  new Intl.DateTimeFormat(LOCALE[lang], { day: 'numeric', month: 'long', year: 'numeric' }).format(d);

export const fmtNum = (n: number, lang: Lang, opts?: Intl.NumberFormatOptions) =>
  new Intl.NumberFormat(LOCALE[lang], opts).format(n);

/** Reading time, shared by the blog list and post pages. */
export const readMinutes = (body = '') => Math.max(2, Math.round(body.split(/\s+/).length / 220));

/** Strings shared by several components. Page-specific copy stays in its own view. */
export const UI = {
  vi: {
    langName: 'Tiếng Việt',
    switchTo: 'English',
    switchLabel: 'Read this page in English',
    skip: 'Bỏ qua tới nội dung',
    homeLabel: 'behitek, về trang chủ',
    navLabel: 'Chính',
    chat: 'Nhắn tin',
    cta: 'Nhận đề xuất miễn phí',
    ctaShort: 'Đề xuất miễn phí',
    minRead: (n: number) => `${n} phút đọc`,
    postLang: { vi: 'Tiếng Việt', en: 'English' } as Record<Lang, string>,
  },
  en: {
    langName: 'English',
    switchTo: 'Tiếng Việt',
    switchLabel: 'Xem trang này bằng tiếng Việt',
    skip: 'Skip to content',
    homeLabel: 'behitek, back to home',
    navLabel: 'Main',
    chat: 'Chat',
    cta: 'Get a free proposal',
    ctaShort: 'Free proposal',
    minRead: (n: number) => `${n} min read`,
    postLang: { vi: 'Vietnamese', en: 'English' } as Record<Lang, string>,
  },
} satisfies Record<Lang, unknown>;
