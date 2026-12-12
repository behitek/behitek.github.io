import { defineWranglerConfig } from 'wrangler/experimental-config';

// Astro builds static files into ../dist first; cf bundles the Worker and uploads ../dist.
export default defineWranglerConfig({
  assetsDirectory: '../dist',
});
