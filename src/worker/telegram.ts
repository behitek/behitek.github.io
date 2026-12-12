import type { Env } from './env';

export const TAG_RE = /#c([A-Za-z0-9_-]{12,40})/;

export async function tg(env: Env, method: string, body: Record<string, unknown>) {
  if (!env.TELEGRAM_BOT_TOKEN) return null;
  const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json<{ ok: boolean; result?: any; description?: string }>().catch(() => null);
}

export async function tgCreateTopic(env: Env, name: string): Promise<number | null> {
  if (!env.TELEGRAM_CHAT_ID || env.TELEGRAM_USE_TOPICS !== '1') return null;
  const res = await tg(env, 'createForumTopic', {
    chat_id: env.TELEGRAM_CHAT_ID,
    name: name.slice(0, 120),
  });
  return res?.ok && res.result?.message_thread_id ? Number(res.result.message_thread_id) : null;
}

export async function tgSendToOwner(env: Env, text: string, threadId?: number | null) {
  if (!env.TELEGRAM_CHAT_ID) return null;
  const payload: Record<string, unknown> = {
    chat_id: env.TELEGRAM_CHAT_ID,
    text: text.slice(0, 4000),
    link_preview_options: { is_disabled: true },
  };
  if (threadId) payload.message_thread_id = threadId;
  return tg(env, 'sendMessage', payload);
}
