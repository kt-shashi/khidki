import type { MetadataRoute } from 'next';
import { jobHref } from '@/features/jobs/job-href';
import { data } from '@/lib/database';
import { site } from '@/lib/site';

export const dynamic = 'force-dynamic';

/** The most addresses one sitemap may hold. */
const LIMIT = 50_000;
const PAGES = ['', '/companies', '/about', '/sources', '/removal', '/privacy', '/terms'];

export default function sitemap(): MetadataRoute.Sitemap {
  const { directory } = data();
  return [
    ...PAGES.map((path) => ({ url: `${site.url}${path}` })),
    ...directory.companies().map(({ slug }) => ({ url: `${site.url}/companies/${slug}` })),
    ...directory
      .indexableJobs()
      .map((job) => ({ url: `${site.url}${jobHref(job)}`, lastModified: job.listedAt })),
  ].slice(0, LIMIT);
}
