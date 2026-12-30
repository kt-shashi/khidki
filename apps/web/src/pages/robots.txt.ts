import type { APIRoute } from 'astro';
import { to } from '@/lib/links';

/**
 * Crawlers read this only at the top of a domain, so it starts to count once
 * the site has a domain of its own. Until then, pages that should not be listed
 * say so themselves.
 */
export const GET: APIRoute = ({ site }) =>
  new Response(
    [
      'User-agent: *',
      `Disallow: ${to('/search/')}`,
      `Disallow: ${to('/saved/')}`,
      '',
      `Sitemap: ${new URL(to('/sitemap.xml'), site).href}`,
      '',
    ].join('\n'),
  );
