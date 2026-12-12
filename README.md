# behitek.com

Personal portfolio & technical blog for **Hieu Nguyen (`behitek`)**, AI Engineering Leader & Applied AI Engineer.

Built with **Astro** (static output + MDX + self-hosted fonts + Shiki) and a single **Cloudflare Worker** (`src/worker.ts`) running 100% on the **Cloudflare Free Plan**:

- **Design:** Systems Blueprint (Dark Precision default + Crisp Technical Light mode, `⌘K` Command Palette, interactive AI Architecture Pipeline).
- **i18n:** English default (`/`) and Vietnamese (`/vi/`), with `hreflang`, localized 404s, and 301 SEO redirects for legacy URLs in `public/_redirects`.
- **Blog:** Write posts in Markdown/MDX under `src/content/blog/` (supports `:::tip`, `:::warning`, `:::info` admonitions, auto TOC, code copy, RSS, and sitemap).
- **Messenger / Zalo-style Live Chat:** Anonymous visitor sessions (with optional name & email/phone) protected by **Cloudflare Turnstile**, persisted via SQLite **Durable Object (`ChatRoom`)** with Hibernating WebSockets, bridged two-way to **Telegram** (supports both **Forum Topics**, 1 topic per visitor, and direct Reply mode).
- **First-Party Visitor & Click Analytics:** Ultra-lightweight beacon (`POST /api/t`) stored in SQLite **Durable Object (`AnalyticsStore`)**, tracking daily/monthly views, unique visitors, clicks, scroll depth, referrers, countries, and per-visitor activity timelines at `/admin`.

---

## Writing a New Blog Post

Create a `.md` or `.mdx` file in `src/content/blog/`:

```markdown
---
title: "Your Post Title"
description: "Short SEO summary"
date: 2026-12-12
language: en # or vi
category: AI/ML
tags: [rag, agents]
---

Write Markdown here. Admonitions like `:::tip` work out of the box.
```

---

## Local Development

```bash
npm install
npm run dev          # Astro dev server (UI & blog only)
npm run preview      # Full build + Cloudflare Workers runtime (Live Chat + Analytics + /admin)
```

---

## Deploying to Cloudflare Free Plan

Uses `cf` CLI (`deploy/cloudflare.config.ts`, Worker `behitek-v2`, domain `behitek.com`):

1. Set Worker secrets:
   ```bash
   cd deploy
   npx cf workers secrets update TURNSTILE_SECRET --worker behitek-v2 --type secret_text --text "<value>"
   npx cf workers secrets update TELEGRAM_BOT_TOKEN --worker behitek-v2 --type secret_text --text "<value>"
   npx cf workers secrets update TELEGRAM_CHAT_ID --worker behitek-v2 --type secret_text --text "<value>"
   npx cf workers secrets update TG_SECRET --worker behitek-v2 --type secret_text --text "<value>"
   npx cf workers secrets update ADMIN_SECRET --worker behitek-v2 --type secret_text --text "<value>"
   # Optional: enable 1 Telegram Forum Topic per visitor (for supergroups with Topics enabled)
   npx cf workers secrets update TELEGRAM_USE_TOPICS --worker behitek-v2 --type secret_text --text "1"
   ```
2. Deploy:
   ```bash
   npm run deploy
   ```
3. Register the Telegram webhook once by opening:
   ```
   https://behitek.com/api/tg/setup?secret=<YOUR_TG_SECRET>
   ```
4. Open `https://behitek.com/admin` and click **Send login link & code to my email** (sent via Cloudflare Email Routing to `NOTIFY_EMAIL`, stays signed in for 30 days). You can also optionally put `behitek.com/admin` behind **Cloudflare Zero Trust Access** and set `CF_ACCESS_TEAM_DOMAIN` + `CF_ACCESS_AUD` for zero-click Access login.
