export interface Env {
  ASSETS: Fetcher;
  CHAT: DurableObjectNamespace;
  ANALYTICS: DurableObjectNamespace;

  /** Cloudflare Turnstile secret key (optional in local dev). */
  TURNSTILE_SECRET?: string;
  /** Secret used to HMAC-sign verified chat sessions (falls back to TG_SECRET). */
  CHAT_SIGNING_SECRET?: string;

  /** Telegram bot token from @BotFather. */
  TELEGRAM_BOT_TOKEN?: string;
  /** Owner's Telegram user ID or Forum Supergroup ID. */
  TELEGRAM_CHAT_ID?: string;
  /** Set to "1" if TELEGRAM_CHAT_ID is a Forum Supergroup (1 topic per visitor). */
  TELEGRAM_USE_TOPICS?: string;
  /** Random secret for Telegram webhook verification and /api/tg/setup. */
  TG_SECRET?: string;

  /** Password/token protecting /admin analytics dashboard & /api/admin/* endpoints. */
  ADMIN_SECRET?: string;
}
