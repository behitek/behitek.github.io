export const SITE = {
  url: 'https://behitek.com',
  name: 'behitek',
  domain: 'behitek.com',
  person: 'Hieu Nguyen',
  personVi: 'Hiếu Nguyễn',
  locationEn: 'Hanoi, Vietnam',
  locationVi: 'Hà Nội, Việt Nam',
  email: 'hello@behitek.com',
  avatar: '/images/me.webp',
  ogImage: '/og.png',
  /** Public Cloudflare Turnstile site key (secret lives in Worker env as TURNSTILE_SECRET). */
  turnstileSiteKey: '0x4AAAAAAGZJc0DwvLQr940d',
  links: {
    github: 'https://github.com/behitek',
    linkedin: 'https://www.linkedin.com/in/behitek',
    x: 'https://x.com/behitek_',
    luyencode: 'https://luyencode.net',
    ieee: 'https://ieeexplore.ieee.org/document/9953780',
    thesis: 'https://hdl.handle.net/10119/18163',
  },
} as const;
