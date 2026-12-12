# behitek.com

Personal portfolio & technical blog for **Hieu Nguyen (`behitek`)**, AI Engineering Leader & Applied AI Engineer.

Built with **Astro** (static output + MDX + self-hosted fonts + Shiki) and a single **Cloudflare Worker** (`src/worker.ts`) running 100% on the **Cloudflare Free Plan**:

- **Design:** Systems Blueprint (Dark Precision default + Crisp Technical Light mode, `⌘K` Command Palette, interactive AI Architecture Pipeline).
- **i18n:** English default (`/`) and Vietnamese (`/vi/`), with `hreflang`, localized 404s, and 301 SEO redirects for legacy URLs in `public/_redirects`.
- **Blog:** Write posts in Markdown/MDX under `src/content/blog/` (supports `:::tip`, `:::warning`, `:::info` admonitions, auto TOC, code copy, RSS, and sitemap).
- **Messenger / Zalo-style Smart Live Chat:** Guided chat routes + chat-native name/email/phone collection (no traditional form), protected by **Cloudflare Turnstile**, persisted via SQLite **Durable Object (`ChatRoom`)** with Hibernating WebSockets, manageable with live replies in `/admin` and bridged two-way to **Telegram**. Supports an **optional, rate-limited local LLM** (OpenAI-compatible `llama-server` via secure Cloudflare Tunnel) with graceful offline fallback and automatic human takeover.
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

---

## Optional: Connect Local Llama (OpenAI-Compatible API)

Live chat works 100% without an LLM. To optionally enable AI-assisted replies from a local `llama-server` (with automatic fallback whenever your machine is offline):

1. Start your local `llama-server` bound to localhost with a strong API key:
   ```bash
   llama-server -m /path/to/model.gguf --host 127.0.0.1 --port 8080 --api-key "<STRONG_RANDOM_KEY>"
   ```
2. Expose `http://127.0.0.1:8080` securely via a **Cloudflare Tunnel** (`cloudflared`) on a private hostname like `https://llm.behitek.com` (optionally add a Cloudflare Zero Trust Access Service Token policy so only this Worker can reach it).
3. Configure the optional Worker secrets on `behitek-v2`:
   ```bash
   cd deploy
   npx cf workers secrets update LLM_BASE_URL --worker behitek-v2 --type secret_text --text "https://llm.behitek.com/v1"
   npx cf workers secrets update LLM_API_KEY --worker behitek-v2 --type secret_text --text "<STRONG_RANDOM_KEY>"
   npx cf workers secrets update LLM_MODEL --worker behitek-v2 --type secret_text --text "local"
   # Optional: daily cap across all visitors (default: 120) & timeout in ms (default: 8000)
   npx cf workers secrets update LLM_DAILY_LIMIT --worker behitek-v2 --type secret_text --text "120"
   # Optional: if protected by Cloudflare Zero Trust Access Service Token
   npx cf workers secrets update LLM_CF_ACCESS_CLIENT_ID --worker behitek-v2 --type secret_text --text "<client-id>"
   npx cf workers secrets update LLM_CF_ACCESS_CLIENT_SECRET --worker behitek-v2 --type secret_text --text "<client-secret>"
   ```
4. Built-in guardrails:
   - Per-visitor rate limit: **3 AI replies/min** and **12 AI replies/day**.
   - Global rate limit: **120 AI calls/day** (configurable via `LLM_DAILY_LIMIT`).
   - Short timeout (8s) + 60s circuit-breaker cooldown after 2 consecutive failures so visitors never stall if your home machine is asleep.
   - Automatic **Human Takeover**: replying from `/admin` or Telegram pauses AI for that conversation automatically. You can also pause/resume AI globally or run a live **Test LLM** check right from `/admin`.
