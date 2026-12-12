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

  /**
   * Optional OpenAI-compatible local LLM endpoint (e.g. https://llm.behitek.com/v1 or https://llm.behitek.com).
   * If unset or unreachable, chat gracefully falls back to predefined routes + human chat.
   */
  LLM_BASE_URL?: string;
  /** Optional Bearer API key for the local LLM server (sent as Authorization: Bearer <key>). */
  LLM_API_KEY?: string;
  /** Optional model name passed to /v1/chat/completions (defaults to "local"). */
  LLM_MODEL?: string;
  /** Optional Cloudflare Access Service Token headers if the LLM tunnel is protected by CF Access. */
  LLM_CF_ACCESS_CLIENT_ID?: string;
  LLM_CF_ACCESS_CLIENT_SECRET?: string;
  /** Optional global daily cap for LLM calls (default: 120). */
  LLM_DAILY_LIMIT?: string;
  /** Optional per-request timeout in ms (default: 8000, max 15000). */
  LLM_TIMEOUT_MS?: string;
}
