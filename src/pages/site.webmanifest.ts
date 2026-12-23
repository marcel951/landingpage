import type { APIRoute } from 'astro';
import { site } from '../config/site.mjs';

export const GET: APIRoute = () => new Response(JSON.stringify({
  name: site.title,
  short_name: site.name,
  description: site.manifestDescription,
  start_url: '/',
  display: 'standalone',
  background_color: '#f5f5f2',
  theme_color: '#3855b3',
  icons: [{ src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' }],
}, null, 2), {
  headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' },
});
