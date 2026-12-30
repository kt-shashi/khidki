import { findSource } from '@khidki/core';
import type { APIRoute } from 'astro';
import { companies, jobs } from '@/build/catalogue';
import { jobPath } from '@/features/jobs/job-path';
import { to } from '@/lib/links';

/** The most addresses one sitemap may hold. */
const LIMIT = 50_000;
const PAGES = ['/', '/companies/', '/about/', '/sources/', '/removal/', '/privacy/', '/terms/'] as const;

/** Every page worth finding. Jobs shared by job boards are left out, because they ask for that. */
export const GET: APIRoute = ({ site }) => {
  const entry = (path: `/${string}`, changed?: string) => {
    const address = new URL(to(path), site).href;
    return `<url><loc>${address}</loc>${changed ? `<lastmod>${changed}</lastmod>` : ''}</url>`;
  };
  const entries = [
    ...PAGES.map((path) => entry(path)),
    ...companies.map(({ slug }) => entry(`/companies/${slug}/`)),
    ...jobs
      .filter(({ source }) => findSource(source)?.kind === 'employer')
      .map((job) => entry(jobPath(job), new Date(job.listedAt).toISOString())),
  ].slice(0, LIMIT);
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`,
  );
};
