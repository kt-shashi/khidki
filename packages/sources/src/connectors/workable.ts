import { z } from 'zod';
import type { Connector } from '../connector.ts';
import { nameFromSlug, readEach, toIso } from './parsing.ts';

const jobSchema = z.object({
  shortcode: z.string(),
  title: z.string(),
  url: z.string(),
  application_url: z.string().nullish(),
  telecommuting: z.boolean().nullish(),
  department: z.string().nullish(),
  employment_type: z.string().nullish(),
  published_on: z.string().nullish(),
  city: z.string().nullish(),
  state: z.string().nullish(),
  country: z.string().nullish(),
  locations: z
    .array(
      z.object({
        city: z.string().nullish(),
        region: z.string().nullish(),
        country: z.string().nullish(),
        countryCode: z.string().nullish(),
      }),
    )
    .nullish(),
  description: z.string().nullish(),
});

const join = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(', ');

export const workable: Connector = {
  source: 'workable',
  coverage: 'complete',
  pace: { site: 'apply.workable.com', intervalMs: 5_000 },

  async read({ board, company }, http, { brief = false, etag } = {}) {
    const url = `https://apply.workable.com/api/v1/widget/accounts/${encodeURIComponent(board)}`;
    const answer = await http.get(brief ? url : `${url}?details=true`, { etag });
    const account = z
      .object({ name: z.string().nullish(), jobs: z.array(z.unknown()) })
      .parse(JSON.parse(answer.body));

    const feed = readEach(account.jobs, jobSchema, (job) => ({
      externalId: job.shortcode,
      title: job.title,
      company: company ?? account.name ?? nameFromSlug(board),
      url: job.url,
      applyUrl: job.application_url,
      locations: job.locations?.length
        ? job.locations.map((at) => ({ text: join(at.city, at.region, at.country), country: at.countryCode }))
        : [{ text: join(job.city, job.state, job.country) }],
      workMode: job.telecommuting ? 'remote' : null,
      department: job.department,
      employmentType: job.employment_type,
      descriptionHtml: job.description ?? '',
      postedAt: toIso(job.published_on),
    }));
    return { ...feed, etag: answer.etag };
  },
};
