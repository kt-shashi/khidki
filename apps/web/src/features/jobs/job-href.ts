import { slugify } from '@khidki/core';

const ID = /(?:^|-)([0-9a-f]{12})$/;

/** A readable address that ends in the job's id: `/jobs/data-analyst-acme-3f9a1c2b7d4e`. */
export function jobHref(job: { id: string; title: string; company: { name: string } }): `/jobs/${string}` {
  const words = slugify(`${job.title} ${job.company.name}`, 70);
  return `/jobs/${words ? `${words}-` : ''}${job.id}`;
}

/** Only the id matters, so links keep working when an employer edits a title. */
export function jobIdFrom(slug: string): string | null {
  return ID.exec(slug)?.[1] ?? null;
}
