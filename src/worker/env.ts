export interface Env {
  ASSETS: Fetcher;
  CHAT: DurableObjectNamespace;
  ANALYTICS: DurableObjectNamespace;
  MAILER?: SendEmail;

  /** Cloudflare Turnstile secret key (optional in local dev). */
  TURNSTILE_SECRET?: string;
  /** Secret used to HMAC-sign verified chat sessions and admin cookies (falls back to ADMIN_SECRET / TG_SECRET). */
  CHAT_SIGNING_SECRET?: string;

  /** Telegram bot token from @BotFather. */
  TELEGRAM_BOT_TOKEN?: string;
  /** Owner's Telegram user ID or Forum Supergroup ID. */
  TELEGRAM_CHAT_ID?: string;
  /** Set to "1" if TELEGRAM_CHAT_ID is a Forum Supergroup (1 topic per visitor). */
  TELEGRAM_USE_TOPICS?: string;
  /** Random secret for Telegram webhook verification and /api/tg/setup. */
  TG_SECRET?: string;

  /** Verified Cloudflare Email Routing destination for passwordless admin login links/codes. */
  NOTIFY_EMAIL?: string;
  /** Optional Cloudflare Access team domain (e.g. "behitek.cloudflareaccess.com") for zero-click Access login. */
  CF_ACCESS_TEAM_DOMAIN?: string;
  /** Optional Cloudflare Access Application Audience (AUD) tag. */
  CF_ACCESS_AUD?: string;
  /** Optional comma-separated allowed admin emails for Cloudflare Access (defaults to NOTIFY_EMAIL). */
  ADMIN_EMAILS?: string;
  /** Signing key / optional Bearer token for /admin API. */
  ADMIN_SECRET?: string;
}
