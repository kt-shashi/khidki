import type { Salary } from '@khidki/core';
import { z } from 'zod';
import type { Connector } from '../connector.ts';
import { nameFromPage, nameFromSlug, readEach, toIso, toWorkMode } from './parsing.ts';

const jobSchema = z.object({
  id: z.string(),
  text: z.string(),
  hostedUrl: z.string(),
  applyUrl: z.string().nullish(),
  createdAt: z.number().nullish(),
  country: z.string().nullish(),
  workplaceType: z.string().nullish(),
  categories: z
    .object({
      location: z.string().nullish(),
      allLocations: z.array(z.string()).nullish(),
      commitment: z.string().nullish(),
      department: z.string().nullish(),
      team: z.string().nullish(),
    })
    .nullish(),
  description: z.string().nullish(),
  lists: z.array(z.object({ text: z.string(), content: z.string() })).nullish(),
  additional: z.string().nullish(),
  salaryRange: z
    .object({
      min: z.number().nullish(),
      max: z.number().nullish(),
      currency: z.string().nullish(),
      interval: z.string().nullish(),
    })
    .nullish(),
});
type LeverJob = z.infer<typeof jobSchema>;

/** The country belongs to the main location. Other locations speak for themselves. */
function locationsOf({ categories, country }: LeverJob) {
  const main = categories?.location ?? '';
  const others = (categories?.allLocations ?? []).filter((location) => location !== main);
  return [{ text: main, country }, ...others.map((text) => ({ text }))];
}

function salaryOf(range: LeverJob['salaryRange']): Salary | null {
  if (!range?.currency || !(range.min || range.max)) return null;
  const period = /hour/.test(range.interval ?? '')
    ? 'hour'
    : /month/.test(range.interval ?? '')
      ? 'month'
      : 'year';
  return { min: range.min || null, max: range.max || null, currency: range.currency.toUpperCase(), period };
}

export const lever: Connector = {
  source: 'lever',
  coverage: 'complete',
  pace: { site: 'api.lever.co', intervalMs: 1_000 },

  async findName(board, http) {
    return nameFromPage(await http.getText(`https://jobs.lever.co/${encodeURIComponent(board)}`));
  },

  async read({ board, company }, http, { etag } = {}) {
    const url = `https://api.lever.co/v0/postings/${encodeURIComponent(board)}?mode=json`;
    const answer = await http.get(url, { etag });
    const postings = z.array(z.unknown()).parse(JSON.parse(answer.body));

    const feed = readEach(postings, jobSchema, (job) => ({
      externalId: job.id,
      title: job.text,
      company: company ?? nameFromSlug(board),
      url: job.hostedUrl,
      applyUrl: job.applyUrl,
      locations: locationsOf(job),
      workMode: toWorkMode(job.workplaceType),
      department: job.categories?.department ?? job.categories?.team,
      employmentType: job.categories?.commitment,
      salary: salaryOf(job.salaryRange),
      descriptionHtml: [
        job.description ?? '',
        ...(job.lists ?? []).map((list) => `<h3>${list.text}</h3><ul>${list.content}</ul>`),
        job.additional ?? '',
      ].join('\n'),
      postedAt: toIso(job.createdAt),
    }));
    return { ...feed, etag: answer.etag };
  },
};
