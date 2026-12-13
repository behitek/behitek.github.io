# behitek.com project notes

## Content & copy style
- Never use em-dashes (—) in user-facing copy, UI strings, or comments.
  Use commas, colons, periods, or restructure the sentence instead.
  (Site copy is EN + VI; keep both languages consistent.)
- Contact flow is async-first: the site has NO live chat widget. Messages
  go through /contact (form -> owner email + Telegram). The old chat code
  (LiveChat.astro, /api/chat/*, ChatRoom DO) is dormant in the tree on
  purpose; do not wire it back into pages.

## Deploy
- Production deploys from the `deploy/` folder config (worker `behitek-v2`,
  custom domain behitek.com), NOT from the root wrangler.jsonc and NOT via
  GitHub Workers Builds.
- Command: `nvm use` (Node 24 required for astro build), then
  `cd deploy && cf deploy`.
- The Cloudflare auth has two accounts. For non-interactive deploys set
  CLOUDFLARE_ACCOUNT_ID=705b490dcb9300e323a444d022bf95e8 (Personal account,
  which hosts behitek.com).
- After deploy, also push commits to GitHub (origin/main) so the repo stays
  in sync with what is live.