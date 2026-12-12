import { bindings, defineConfig, exports } from 'cf/config';

// behitek.com v3: static Astro build (../dist) + single Cloudflare Worker on Free Plan:
//   - Live Chat (/api/chat/verify, /api/chat/ws) backed by ChatRoom SQLite Durable Object
//   - Telegram two-way bridge (/api/tg/hook, /api/tg/setup) supporting Forum Topics & Reply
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
      ChatRoom: exports.durableObject({ storage: 'sqlite' }),
      AnalyticsStore: exports.durableObject({ storage: 'sqlite' }),
      // Retained empty stubs so existing behitek-v2 DO namespaces migrate cleanly
      Quota: exports.durableObject({ storage: 'sqlite' }),
      Leads: exports.durableObject({ storage: 'sqlite' }),
    },
    env: {
      ASSETS: bindings.assets(),
      CHAT: bindings.durableObject({ worker: 'behitek-v2', exportName: 'ChatRoom' }),
      ANALYTICS: bindings.durableObject({ worker: 'behitek-v2', exportName: 'AnalyticsStore' }),
      MAILER: bindings.sendEmail({ allowedSenderAddresses: ['chat@behitek.com'] }),
    },
  },
});
