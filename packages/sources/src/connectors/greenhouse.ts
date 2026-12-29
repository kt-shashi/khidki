import { decodeHTML } from 'entities';
import { z } from 'zod';
import type { Connector } from '../connector.ts';
import { nameFromSlug, readEach, toIso, toWorkMode } from './parsing.ts';

const named = z.object({ name: z.string().nullish(), location: z.string().nullish() });
const jobSchema = z.object({
  id: z.number(),
  title: z.string(),
  absolute_url: z.string(),
  company_name: z.string().nullish(),
  location: z.object({ name: z.string().nullish() }).nullish(),
  offices: z.array(named).nullish(),
  departments: z.array(named).nullish(),
  metadata: z.array(z.object({ name: z.string().nullish(), value: z.unknown() })).nullish(),
  first_published: z.string().nullish(),
  updated_at: z.string().nullish(),
  content: z.string().nullish(),
});
type GreenhouseJob = z.infer<typeof jobSchema>;

/** Employers add their own fields, such as "Workplace Type: Hybrid". */
function customField(job: GreenhouseJob, name: RegExp): string | null {
  const value = job.metadata?.find((field) => name.test(field.name ?? ''))?.value;
  return typeof value === 'string' ? value : null;
}

/** "Remote" on its own names no place. The offices attached to the job often do. */
function locationsOf(job: GreenhouseJob): { text: string }[] {
  const stated = job.location?.name?.trim() ?? '';
  const place = stated.replace(/remote|hybrid|flexible|multiple|various|locations?|[^a-z]/gi, '');
  if (place) return [{ text: stated }];
  const offices = (job.offices ?? []).map((office) => office.location || office.name || '').filter(Boolean);
  return [stated, ...offices].filter(Boolean).map((text) => ({ text }));
}

export const greenhouse: Connector = {
  source: 'greenhouse',
  coverage: 'complete',
  pace: { site: 'boards-api.greenhouse.io', intervalMs: 250 },

  async read({ board, company }, http, { brief = false, etag } = {}) {
    const url = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(board)}/jobs`;
    const answer = await http.get(brief ? url : `${url}?content=true`, { etag });
    const { jobs } = z.object({ jobs: z.array(z.unknown()) }).parse(JSON.parse(answer.body));

    const feed = readEach(jobs, jobSchema, (job) => ({
      externalId: String(job.id),
      title: job.title,
      company: company ?? job.company_name ?? nameFromSlug(board),
      url: job.absolute_url,
      locations: locationsOf(job),
      workMode: toWorkMode(customField(job, /workplace|work (?:model|type|arrangement)|remote/i)),
      department: job.departments?.[0]?.name,
      employmentType: customField(job, /employment type|job type|time type/i),
      // Greenhouse escapes the description's markup, so it has to be unescaped once.
      descriptionHtml: decodeHTML(job.content ?? ''),
      postedAt: toIso(job.first_published ?? job.updated_at),
    }));
    return { ...feed, etag: answer.etag };
  },
};
