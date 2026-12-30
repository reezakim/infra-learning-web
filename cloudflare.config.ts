import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    // Must match the Worker name in the Cloudflare dashboard.
    name: 'infra-learning-web',
    compatibilityDate: '2026-12-01',
    // Serves src/pages/404.astro for unknown addresses.
    assets: { notFoundHandling: '404-page' },
  },
});
