import { defineMiddleware } from 'astro:middleware';
import { env } from 'cloudflare:workers';
import { adminEmail, missingSettings } from './lib/access';

export const onRequest = defineMiddleware(async (context, next) => {
  // The matched route decides, not the typed address, so an encoded path can't slip past.
  if (!context.routePattern.startsWith('/admin')) return next();

  const { request, url, locals } = context;
  // `astro dev` has no Access in front of it. This branch is removed from the production build.
  const email = import.meta.env.DEV ? 'dev@localhost' : await adminEmail(request, env);
  if (!email) {
    const missing = missingSettings(env);
    const reason = missing.length
      ? `Admin belum siap. Secret yang belum diisi di Cloudflare: ${missing.join(', ')}.`
      : 'Halaman ini hanya untuk pemilik situs.';
    return new Response(reason, { status: 403, headers: PRIVATE });
  }
  if (request.method !== 'GET' && request.method !== 'HEAD' && request.headers.get('Origin') !== url.origin)
    return new Response('Permintaan dari situs lain ditolak.', { status: 403, headers: PRIVATE });

  locals.admin = email;
  const response = await next();
  for (const [name, value] of Object.entries(PRIVATE)) response.headers.set(name, value);
  return response;
});

const PRIVATE = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'same-origin',
};
