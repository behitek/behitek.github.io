import type { Env } from './env';

export async function tg(env: Env, method: string, body: Record<string, unknown>) {
  if (!env.TELEGRAM_BOT_TOKEN) return null;
  const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json<{ ok: boolean; result?: any; description?: string }>().catch(() => null);
}

/** Fire-and-forget notification to the owner (admin login codes, contact form pings). */
export async function tgSendToOwner(env: Env, text: string) {
  if (!env.TELEGRAM_CHAT_ID) return null;
  return tg(env, 'sendMessage', {
    chat_id: env.TELEGRAM_CHAT_ID,
    text: text.slice(0, 4000),
    link_preview_options: { is_disabled: true },
  });
}