import type { Lang } from '../i18n';

export const SITE = {
  url: 'https://behitek.com',
  name: 'behitek',
  person: 'Hiếu Nguyễn',
  personAscii: 'Hieu Nguyen',
  email: 'hello@behitek.com',
  phone: '+84372615855',
  phoneDisplay: '0372 615 855',
  /** Public Turnstile site key for the proposal form (secret lives in the Worker as TURNSTILE_SECRET). */
  turnstileSiteKey: '0x4AAAAAAGZJc0DwvLQr940d',
  links: {
    github: 'https://github.com/behitek',
    linkedin: 'https://www.linkedin.com/in/behitek',
    x: 'https://x.com/behitek_',
  },
};

/** Copy that belongs to the site as a whole, per locale. */
export const SITE_TEXT = {
  vi: {
    role: 'Kỹ sư AI & Fullstack',
    /** Owner can't pick up during office hours: say so wherever the number shows. */
    phoneNote: 'Nhắn tin bất cứ lúc nào, gọi sau 18:00',
    /** Promise shown under every proposal form. */
    proposalTurnaround: '2 ngày làm việc',
    title: 'Hiếu Nguyễn (behitek): kỹ sư AI & fullstack cho doanh nghiệp Việt',
    description:
      'Hiếu Nguyễn (behitek): kỹ sư AI & fullstack. Gửi website, nhận đề xuất cải thiện miễn phí về kỹ thuật và tính năng. Làm phần mềm, công cụ và AI Agent cho doanh nghiệp Việt. Người xây và vận hành luyencode.net.',
  },
  en: {
    role: 'AI & Fullstack Engineer',
    phoneNote: 'Text any time; calls after 6 pm Vietnam time (GMT+7)',
    proposalTurnaround: '2 working days',
    title: 'Hiếu Nguyễn (behitek): AI & fullstack engineer for businesses in Vietnam',
    description:
      'Hiếu Nguyễn (behitek), AI & fullstack engineer. Send your website and get a free proposal for improving it, covering both engineering and features. I build software, tools and AI agents for businesses in Vietnam, and I built and run luyencode.net.',
  },
} satisfies Record<Lang, Record<string, string>>;

/** Main navigation; hrefs are locale-neutral, localize them with lp(). */
export const NAV: Record<Lang, { href: string; label: string }[]> = {
  vi: [
    { href: '/#services', label: 'Dịch vụ' },
    { href: '/projects', label: 'Dự án' },
    { href: '/blog', label: 'Blog' },
    { href: '/about', label: 'Về tôi' },
  ],
  en: [
    { href: '/#services', label: 'Services' },
    { href: '/projects', label: 'Projects' },
    { href: '/blog', label: 'Blog' },
    { href: '/about', label: 'About' },
  ],
};

export function mailto(subject: string, body = '') {
  return `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}${body ? `&body=${encodeURIComponent(body)}` : ''}`;
}
