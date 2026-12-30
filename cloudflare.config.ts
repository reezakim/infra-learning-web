import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    // Must match the Worker name in the Cloudflare dashboard.
    name: 'infra-learning-web',
    compatibilityDate: '2026-12-01',
  },
});
