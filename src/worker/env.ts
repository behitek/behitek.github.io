export interface Env {
  ASSETS: Fetcher;
  ANALYTICS: DurableObjectNamespace;
  MAILER?: SendEmail;

  /** Cloudflare Turnstile secret key (contact form + admin login gate; unset = local dev auto-pass). */
  TURNSTILE_SECRET?: string;
  /** Legacy fallback secret for admin cookie signing (kept so existing session cookies stay valid). */
  CHAT_SIGNING_SECRET?: string;

  /** Telegram bot token from @BotFather. */
  TELEGRAM_BOT_TOKEN?: string;
  /** Owner's Telegram user ID or group ID (login codes + contact form notifications). */
  TELEGRAM_CHAT_ID?: string;
  /** Random secret historically used for the (removed) Telegram chat webhook. */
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