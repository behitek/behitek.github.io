import { bindings, defineConfig, exports } from 'cf/config';

// behitek.com: static Astro build (../dist) + single Cloudflare Worker on Free Plan:
//   - Async Contact Form (/api/contact) -> owner email via MAILER + Telegram ping
//   - Passwordless Admin Login (magic link / 6-digit code, Turnstile-gated, 10 codes/day)
//   - First-party Visitor & Click Analytics (/api/t, /admin, /api/admin/*) backed by AnalyticsStore SQLite DO
export default defineConfig({
  worker: {
    name: 'behitek-v2',
    compatibilityDate: '2026-11-30',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: '../src/worker.ts',
    observability: { enabled: true },
    assets: {
      htmlHandling: 'auto-trailing-slash',
      notFoundHandling: '404-page',
      runWorkerFirst: ['/api/*', '/admin', '/admin/*'],
    },
    workersDev: true,
    domains: ['behitek.com'],
    exports: {
      AnalyticsStore: exports.durableObject({ storage: 'sqlite' }),
      // Retired live-chat DO namespace: tombstone so Cloudflare deprovisions it
      // (the class no longer exists in code; chat history was mirrored to Telegram).
      ChatRoom: { type: 'durable-object', state: 'deleted' },
      // Retained empty stubs so existing behitek-v2 DO namespaces migrate cleanly
      Quota: exports.durableObject({ storage: 'sqlite' }),
      Leads: exports.durableObject({ storage: 'sqlite' }),
    },
    env: {
      ASSETS: bindings.assets(),
      ANALYTICS: bindings.durableObject({ worker: 'behitek-v2', exportName: 'AnalyticsStore' }),
      MAILER: bindings.sendEmail({ allowedSenderAddresses: ['chat@behitek.com'] }),
    },
  },
});