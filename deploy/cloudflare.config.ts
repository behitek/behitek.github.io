import { bindings, defineConfig, exports } from 'cf/config';

// behitek.com: static Astro build (./dist) + Worker routes for the proposal form (/api/request),
// the visitor-site screenshot (/api/snapshot),
// live chat (/api/chat/ws) and the Telegram relay (/api/tg/*).
// Secrets (set with `npx cf workers secrets update <NAME> --worker behitek-v2 --type secret_text --text ...`):
//   TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, TG_SECRET, NOTIFY_EMAIL, TURNSTILE_SECRET
export default defineConfig({
  worker: {
    name: 'behitek-v2',
    compatibilityDate: '2026-11-30',
    entrypoint: '../src/worker.ts',
    observability: { enabled: true },
    assets: {
      htmlHandling: 'auto-trailing-slash',
      notFoundHandling: '404-page',
      runWorkerFirst: ['/api/*'],
    },
    workersDev: true,
    domains: ['behitek.com'],
    exports: {
      ChatRoom: exports.durableObject({ storage: 'sqlite' }),
      Quota: exports.durableObject({ storage: 'sqlite' }),
      Leads: exports.durableObject({ storage: 'sqlite' }),
    },
    env: {
      ASSETS: bindings.assets(),
      CHAT: bindings.durableObject({ worker: 'behitek-v2', exportName: 'ChatRoom' }),
      QUOTA: bindings.durableObject({ worker: 'behitek-v2', exportName: 'Quota' }),
      LEADS: bindings.durableObject({ worker: 'behitek-v2', exportName: 'Leads' }),
      MAILER: bindings.sendEmail({ allowedSenderAddresses: ['chat@behitek.com'] }),
      CHAT_LIMIT: bindings.rateLimit({ namespace: '7101', simple: { limit: 12, period: 60 } }),
      REQ_LIMIT: bindings.rateLimit({ namespace: '7103', simple: { limit: 4, period: 60 } }),
      // Browser Run (Workers Free: 10 browser-minutes/day, 1 new browser per 20 s) for /api/snapshot.
      BROWSER: bindings.browser(),
      SNAP_LIMIT: bindings.rateLimit({ namespace: '7104', simple: { limit: 2, period: 60 } }),
    },
  },
});
