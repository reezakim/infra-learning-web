import type { APIRoute } from 'astro';
import { publicList } from '../lib/db';

export const prerender = false;

/** Notes live in the database, so the sitemap made at build time doesn't know them. */
export const GET: APIRoute = async ({ site }) => {
  try {
    const posts = (await publicList()).filter((post) => post.status === 'terbit');
    // Slugs only contain a-z, 0-9 and hyphens, so nothing needs escaping here.
    const urls = posts.map((post) => `<url><loc>${new URL(`/learning/${post.slug}/`, site)}</loc><lastmod>${post.updated_at.slice(0, 10)}</lastmod></url>`);
    return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`, {
      headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'public, max-age=3600' },
    });
  } catch (error) {
    console.error('sitemap could not be built', error);
    return new Response(null, { status: 503 });
  }
};
