// Outbound notifications for live chat: Telegram (primary, two-way) and email (new conversations).
import { EmailMessage } from 'cloudflare:email';
import type { Env } from '../env';

export const TAG_RE = /#c([A-Za-z0-9_-]{12,40})/;

export async function tg(env: Env, method: string, body: Record<string, unknown>) {
  if (!env.TELEGRAM_BOT_TOKEN) return null;
  const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json<{ ok: boolean; result?: unknown; description?: string }>().catch(() => null);
}

export async function tgToOwner(env: Env, text: string) {
  if (!env.TELEGRAM_CHAT_ID) return null;
  return tg(env, 'sendMessage', {
    chat_id: env.TELEGRAM_CHAT_ID,
    text: text.slice(0, 4000),
    link_preview_options: { is_disabled: true },
  });
}

const b64 = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};

/** Plain-text UTF-8 email through the send_email binding (destination must be a verified Email Routing address). */
export async function mailOwner(env: Env, subject: string, text: string) {
  if (!env.MAILER || !env.NOTIFY_EMAIL) return false;
  const from = 'chat@behitek.com';
  const body = b64(text).replace(/.{76}/g, '$&\r\n');
  const raw = [
    `From: "behitek chat" <${from}>`,
    `To: <${env.NOTIFY_EMAIL}>`,
    `Subject: =?UTF-8?B?${b64(subject)}?=`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@behitek.com>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    body,
  ].join('\r\n');
  try {
    await env.MAILER.send(new EmailMessage(from, env.NOTIFY_EMAIL, raw));
    return true;
  } catch (e) {
    console.error('mail failed', e);
    return false;
  }
}

/** Sends a photo (e.g. the visitor's site screenshot) to the owner's Telegram chat. Silent no-op if not configured. */
export async function tgPhotoToOwner(env: Env, bytes: Uint8Array<ArrayBuffer>, caption: string) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return null;
  const form = new FormData();
  form.append('chat_id', env.TELEGRAM_CHAT_ID);
  form.append('caption', caption.slice(0, 1000));
  form.append('photo', new Blob([bytes], { type: 'image/jpeg' }), 'snapshot.jpg');
  try {
    const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendPhoto`, { method: 'POST', body: form });
    return r.ok;
  } catch (e) {
    console.error('tg photo failed', e);
    return false;
  }
}
