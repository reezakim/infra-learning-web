import { bindings, defineConfig } from 'cf/config';

/** ID of the D1 database "catatan". An ID is not a secret: only this account can use it. */
const DATABASE_ID = '';

/** Until the ID is filled in, the CMS only runs on this computer and the online site says notes can't load. */
const ready = Boolean(DATABASE_ID) || !process.env.WORKERS_CI;

export default defineConfig({
  worker: {
    // Must match the Worker name in the Cloudflare dashboard.
    name: 'infra-learning-web',
    compatibilityDate: '2026-12-01',
    assets: {
      // Serves src/pages/404.astro for unknown addresses.
      notFoundHandling: '404-page',
      // Without this, a browser opening these pages gets the 404 page before the Worker is asked.
      runWorkerFirst: ['/admin', '/admin/*', '/learning', '/learning/*', '!/learning/linux/*', '/sitemap-catatan.xml'],
    },
    env: ready
      ? {
          DB: bindings.d1({ id: DATABASE_ID || undefined, name: 'catatan' }),
          // Values live in the dashboard (Settings > Variables and Secrets), and in .dev.vars on this computer.
          ACCESS_TEAM: bindings.secret(),
          ACCESS_AUD: bindings.secret(),
          ADMIN_EMAIL: bindings.secret(),
        }
      : {},
  },
});
