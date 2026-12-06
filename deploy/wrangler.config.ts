import { defineWranglerConfig } from 'wrangler/experimental-config';

// The Astro site is built at the repo root first (`pnpm build:site`); this project only bundles the Worker and uploads ../dist.
export default defineWranglerConfig({
  assetsDirectory: '../dist',
});
