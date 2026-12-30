// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  site: 'https://reezakim.my.id',
  // Images are optimized at build time, so no Cloudflare Images binding is needed.
  adapter: cloudflare({ imageService: 'compile' }),
  // Admin login goes through Cloudflare Access, so no session store is needed.
  session: false,
  integrations: [sitemap({ filter: (page) => !page.includes('/admin') })],
});
