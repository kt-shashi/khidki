import { slugify } from '@khidki/core/browser';

const ID = /(?:^|-)([0-9a-f]{12})$/;

/** A readable address that ends in the job's id: `/jobs/data-analyst-acme-3f9a1c2b7d4e/`. */
export function jobPath(job: { id: string; title: string; company: { name: string } }): `/jobs/${string}/` {
  return `/jobs/${jobSlug(job)}/`;
}

export function jobSlug(job: { id: string; title: string; company: { name: string } }): string {
  const words = slugify(`${job.title} ${job.company.name}`, 70);
  return `${words ? `${words}-` : ''}${job.id}`;
}

/** The part of an address that names a job, or null for the address of anything else. */
export function jobSlugIn(path: string): { slug: string; id: string } | null {
  const slug = /^\/jobs\/([a-z0-9-]+)\/?$/.exec(path)?.[1];
  const id = slug && ID.exec(slug)?.[1];
  return slug && id ? { slug, id } : null;
}
