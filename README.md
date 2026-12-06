# behitek.com

Personal studio site of Hiếu Nguyễn: services, case studies with animated previews, blog, a "request a free proposal" form and live chat. The owner answers both from Telegram.

- **Stack:** Astro 7 (static, MDX) + one Cloudflare Worker (`src/worker.ts`) serving `dist/` and the `/api/*` routes below. It runs on the Workers Free plan.
- **Design:** LCOJ Pass palette (sea `#0b4f9c`, ngọc `#08739a`, sky `#17a9d1`, tint `#eef5fb`), Be Vietnam Pro for headings and body (drawn for Vietnamese diacritics), Bricolage Grotesque only for the wordmark, JetBrains Mono. Tokens are in `src/styles/global.css`.
- **Content:**
  - Blog posts are in `src/content/blog/*.md(x)` and case studies in `src/content/work/*.md`.
  - Each case study names an animated HTML/CSS preview scene (`src/components/previews/`).
  - Old URLs (`/services`, `/contact`, and their `/en/` versions) redirect via `public/_redirects`.
- **Languages:** Vietnamese (default, at `/`) and English (under `/en`). Case studies are translated (`src/content/work-en/`); blog posts keep their own language. See `docs/i18n.md`.
- **Positioning and plans:** `docs/services-brief.md`, `docs/homepage-plan.md`.

## Features

- **Proposal form (`/api/request`):**
  - The visitor sends a website and one contact, and gets a free improvement proposal within 2 working days. There is one proposal per website, deduped by host.
  - It is protected by Cloudflare Turnstile, a per-IP rate limit and a honeypot field.
  - The request opens a live-chat thread, so it reaches the owner the same way as a chat message.
- **Live chat (`/api/chat/ws`):**
  - One `ChatRoom` Durable Object per conversation, using hibernating WebSockets and SQLite history.
  - Every visitor message goes to the owner's Telegram. When the owner replies to that message (Telegram's Reply), the reply appears in the visitor's chat (`/api/tg/hook`).
  - New conversations also send an email through the `send_email` binding. The `from` address is `chat@behitek.com` and the destination is a verified Email Routing address.
- **Internal tools, not exposed publicly:** the 16-check website judge (`src/lib/audit.ts`) and the AI review (`src/lib/review.ts`, Claude). The owner uses them locally when writing proposals.

## Secrets

`wrangler` is not logged in on this machine, so set secrets with `cf`:

```sh
cd deploy
npx cf workers secrets update <NAME> --worker behitek-v2 --type secret_text --text "<value>"
```

| Name | Purpose |
|---|---|
| `TELEGRAM_BOT_TOKEN` | Bot that relays chat messages and form requests to the owner |
| `TELEGRAM_CHAT_ID` | Owner's chat id; only replies from this chat are accepted |
| `TG_SECRET` | Webhook secret; it also guards `/api/tg/setup` |
| `NOTIFY_EMAIL` | Verified Email Routing destination for alerts |
| `TURNSTILE_SECRET` | Turnstile secret for the proposal form (the site key is in `src/lib/site.ts`) |
| `ANTHROPIC_API_KEY` | Optional; only used by the AI review |

**Telegram setup:**
1. Create a bot with @BotFather and set `TELEGRAM_BOT_TOKEN`.
2. Open `https://<host>/api/tg/setup?secret=<TG_SECRET>` once to register the webhook.
3. Send `/id` to the bot. It replies with your chat id; set that as `TELEGRAM_CHAT_ID`.

## Commands (Node ≥ 22.23, see `.nvmrc`)

```sh
pnpm install
pnpm dev            # Astro dev server (no /api routes)
pnpm preview        # build + real Workers runtime on localhost (with /api routes and Durable Objects)
pnpm deploy         # build + cf deploy (Worker `behitek-v2`)
```

For local secrets, put them in `deploy/.dev.vars`. That file is gitignored.

The Cloudflare config lives in `deploy/` (`cloudflare.config.ts`, `wrangler.config.ts`) because `cf` cannot build Astro 6+ yet. Astro builds at the root, then `cf` bundles the Worker and uploads `../dist`.

To serve behitek.com from this Worker, add `domains: ['behitek.com']` to `deploy/cloudflare.config.ts` (after removing the domain from the old `blog` Worker) and deploy.
