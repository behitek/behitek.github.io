// Bindings and secrets of the behitek-v2 Worker (see deploy/cloudflare.config.ts).
// Secrets are optional at runtime: each feature degrades gracefully when its secret is missing.

export interface RateLimiter {
  limit(opts: { key: string }): Promise<{ success: boolean }>;
}

export interface Env {
  ASSETS: Fetcher;
  CHAT: DurableObjectNamespace;
  QUOTA: DurableObjectNamespace;
  LEADS: DurableObjectNamespace;
  MAILER?: SendEmail;
  CHAT_LIMIT?: RateLimiter;
  REQ_LIMIT?: RateLimiter;
  /** Browser Run binding: screenshots of the visitor's site for the hero ("peel your real site"). */
  BROWSER?: Fetcher;
  SNAP_LIMIT?: RateLimiter;

  /** Claude API key for the AI website review (internal tool; no public route uses it now). */
  ANTHROPIC_API_KEY?: string;
  /** Telegram bot that relays chat messages to the owner and carries the owner's replies back. */
  TELEGRAM_BOT_TOKEN?: string;
  /** The owner's Telegram chat id: only messages from this chat are accepted as replies. */
  TELEGRAM_CHAT_ID?: string;
  /** Random string: Telegram sends it back on every webhook call; guards /api/tg/setup; signs snapshot URLs. */
  TG_SECRET?: string;
  /** Verified Email Routing destination that receives new-conversation alerts. */
  NOTIFY_EMAIL?: string;
  /** Turnstile secret for the proposal form. */
  TURNSTILE_SECRET?: string;
}
