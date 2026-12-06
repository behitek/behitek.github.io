# behitek, design v06

Static HTML prototypes of the behitek studio site in the LCOJ Pass **v06** visual language. Plain HTML plus one stylesheet (`behitek-v06.css`), no build step: open `index.html` in a browser. Vietnamese first; `home-en.html` shows the English locale and the language switch. Nothing in the Astro project was changed.

## Goal

The site has one job: a business owner lands, sees what they get, sees proof, and sends their website. Every page is shaped around trust.

1. A clear promise above the fold (who it is for, what result), one primary CTA (free proposal), one secondary (see projects).
2. Proof directly under the hero, in the one brand band of the page (real figures only).
3. Skills shown as evidence: each capability card is tied to a running project and one measured outcome.
4. Case studies as stories: problem, what was built, measured result (cards); context, constraints, approach, architecture sketch, result, client quote slot, CTA (page).
5. Trust builders: timeline of working together with timings, what the proposal contains, pricing approach, guarantees, FAQ, the person behind it, contact clarity (chat answered from Telegram).

## Pages and what they map to

| File | Astro source it redesigns |
| --- | --- |
| `index.html` | prototype index only |
| `home.html`, `home-en.html` | `src/views/Home.astro`, `ProposalForm.astro`, `HeroPeel.astro`, `PostList.astro`, `previews/ProductPreview.astro` |
| `projects.html` | `src/views/Projects.astro` |
| `project.html` | `src/views/Project.astro` + `previews/JudgeScene.astro` (scene redone in HTML/CSS: `.scene`, `.ed`) |
| `blog.html`, `post.html` | `src/views/Blog.astro`, `Post.astro`, `PostList.astro` |
| `about.html` | `src/views/About.astro` |
| `proposal.html` | `src/components/ProposalForm.astro` (states: default with Turnstile, input error, server error, sent) |
| `chat.html` | `src/components/ChatWidget.astro` (closed with badge, open first time, open in conversation; desktop and phone) |
| `404.html` | `src/views/NotFound.astro` |
| header / footer in every page | `Header.astro`, `Footer.astro`, `Logo.astro` |

## Design decisions

- **Tokens.** `behitek-v06.css` carries the LCOJ Pass v2.5 token names and values (`--ink`, `--ink-muted`, `--tint`, `--line`, `--line-strong`, `--brand` = sea, `--action` = ngoc, `--accent` = sky, `--action-soft`, `--band`, `--space-1..8`, `--radius-xs..full`, `--shadow-card`, `--type-*`, `--size-tap`, focus width/offset). The behitek palette already is LCOJ Pass, so the Astro `--sea/--ngoc/--sky` map one-to-one (`--sea` = `--brand`, `--ngoc` = `--action`, `--sky` = `--accent`). `--night` = sea-night `#082f58` (chat header only).
- **Light hero, one brand band.** Hero is white with an ink headline and a sky underline on the key phrase (v06 `.hero2`). The solid brand band is used once per page: proof figures on home, the closing call to action elsewhere. The footer is tint, not a second band.
- **Type.** Be Vietnam Pro for headings and body (Vietnamese diacritics), JetBrains Mono for data and chips, Bricolage Grotesque only for the wordmark. Fonts are copied from the site's `@fontsource` packages into `fonts/`.
- **Verdict semantics removed.** No verdict colours and no green. The old WA/TLE pins of the hero peel become neutral chips (Lỗi, Chậm, Khách nói, Thiếu). Red and amber exist only as `--danger` / `--warn` for form errors. The 404 is no longer "WA · Sai đường dẫn" but a calm `404` chip.
- **360 px first.** Phones get a fixed tab bar (Dịch vụ, Dự án, Blog, Về tôi, Nhắn tin) as on the live site; the chat opens as a bottom sheet. Tap targets are 44 px or more; inputs are 52 px; focus is a 3 px `--action` ring. No horizontal overflow at 360 or 1280 (checked on every page).
- **Contrast (WCAG 2.2 AA).** Computed: ink on white 15.4, muted on white 5.8, muted on tint 5.3, action on white 5.3, action on tint 4.9, action on action-soft 4.7, white on brand 8.0, band-muted on band 6.1, danger on danger-soft 4.8, editor ink 14.7. All at least 4.5.
- **Motion.** Pins pop in, the six tests on the judge scene tick one by one. `prefers-reduced-motion` shows the final frame.
- **Prototype furniture.** The dark strip at the top of each page and the "CẦN NỘI DUNG THẬT" slots are not part of the product.

## Trust elements that need real content from the owner

Flagged in the pages as dashed `.slot` blocks or `[ ... ]` placeholders:

- **Testimonials**: `[Lời nhận xét của khách hàng]` on home and in the case study. None exists in the content. Hide the block if there is none; never use invented quotes.
- **Price**: `[giá từ X]` for the website fix. `services-brief.md` says no number is given yet, so no price is shown. The "0 đ" proposal and "báo giá theo phạm vi" cards are from the brief.
- **Client or technology logos**: not used (none are real or cleared; several clients are anonymised).
- **Zalo link**: the brief says it will be added later; not shown.
- **Number of projects shipped**: "8 dự án" is the count of case studies in `src/content/work`. Other figures (41.000+, 2 triệu+, 25, 8 years, 1 tháng, 200, 2,5 GB, ≤ 150 KB) are copied from the content. The sample-proposal figures (LCP 3,4 s, 3,1 MB, 2,1 s on 4G, "10 ngày") are illustrative, as on the live hero.
- **Proposal contents** (home "Bản đề xuất gồm những gì", `proposal.html` aside, FAQ) mirror the real auto-so report: scorecard, evidence-backed problems, estimated loss / Google Maps reviews / competitors, ideas + free fixes, three priced packages + 20-minute call, delivered as a password-protected link open 45 days. Keep them in sync with `auto-so/.claude/skills/report`.
- **FAQ answers** are written from `services-brief.md` and `homepage-plan.md` (free, one per site, 2 working days, yours to keep, Telegram, call after 18:00). Please confirm wording, especially "no obligation" and "source code and accounts are handed over".
- **Blog**: titles, dates, categories and descriptions are real; read-time minutes are approximate.
- **Post body** on `post.html` is a short excerpt of the real post, with one illustrative SQL block.

## Comparison shots

`shots/<page>-360.png` and `-1280.png` are this design. `shots/_live-*` are the live site (home, projects, project, blog, about); `shots/_v06-*` are the v06 reference pages.
