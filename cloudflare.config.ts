import { bindings, defineConfig } from 'cf/config';

/** ID of the D1 database "catatan". An ID is not a secret: only this account can use it. */
const DATABASE_ID = '3b96de19-b96f-42d3-8dea-915d66f627a2';

/** True in Cloudflare Workers Builds, false on this computer. */
const online = Boolean(process.env.WORKERS_CI);

export default defineConfig({
  worker: {
    // Must match the Worker name in the Cloudflare dashboard.
    name: 'infra-learning-web',
    compatibilityDate: '2026-12-01',
    // The site lives on reezakim.my.id. Same as the dashboard: a deploy stops when these two differ from it.
    workersDev: false,
    // Each branch still gets its own preview address.
    previewUrls: true,
    assets: {
      // Serves src/pages/404.astro for unknown addresses.
      notFoundHandling: '404-page',
      // Without this, a browser opening these pages gets the 404 page before the Worker is asked.
      runWorkerFirst: ['/admin', '/admin/*', '/learning', '/learning/*', '!/learning/linux/*', '/sitemap-catatan.xml'],
    },
    env: {
      // Only the ID: with a name here, deploys stop because the dashboard doesn't report names back.
      DB: bindings.d1({ id: DATABASE_ID }),
      // Online, these three are Secrets in the dashboard (Settings > Variables and Secrets). Declaring them here
      // too would block the first deploy: the dashboard only accepts Secrets once a Worker with code is live.
      ...(!online && {
        ACCESS_TEAM: bindings.secret(),
        ACCESS_AUD: bindings.secret(),
        ADMIN_EMAIL: bindings.secret(),
      }),
    },
  },
});
