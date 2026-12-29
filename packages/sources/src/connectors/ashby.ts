import type { Salary } from '@khidki/core';
import { z } from 'zod';
import type { Connector } from '../connector.ts';
import { nameFromPage, nameFromSlug, readEach, toIso, toWorkMode } from './parsing.ts';

const address = z
  .object({ postalAddress: z.object({ addressCountry: z.string().nullish() }).nullish() })
  .nullish();
const component = z.object({
  compensationType: z.string().nullish(),
  interval: z.string().nullish(),
  currencyCode: z.string().nullish(),
  minValue: z.number().nullish(),
  maxValue: z.number().nullish(),
});
const jobSchema = z.object({
  id: z.string(),
  title: z.string(),
  jobUrl: z.string(),
  applyUrl: z.string().nullish(),
  isListed: z.boolean().nullish(),
  isRemote: z.boolean().nullish(),
  workplaceType: z.string().nullish(),
  location: z.string().nullish(),
  address,
  secondaryLocations: z.array(z.object({ location: z.string().nullish(), address })).nullish(),
  department: z.string().nullish(),
  employmentType: z.string().nullish(),
  publishedAt: z.string().nullish(),
  descriptionHtml: z.string().nullish(),
  compensation: z.object({ summaryComponents: z.array(component).nullish() }).nullish(),
});
type AshbyJob = z.infer<typeof jobSchema>;

function salaryOf(job: AshbyJob): Salary | null {
  const pay = job.compensation?.summaryComponents?.find((part) => part.compensationType === 'Salary');
  if (!pay?.currencyCode || !(pay.minValue || pay.maxValue)) return null;
  const period = /hour/i.test(pay.interval ?? '')
    ? 'hour'
    : /month/i.test(pay.interval ?? '')
      ? 'month'
      : 'year';
  return { min: pay.minValue || null, max: pay.maxValue || null, currency: pay.currencyCode, period };
}

const place = (text: string | null | undefined, where: AshbyJob['address']) => ({
  text: text ?? '',
  country: where?.postalAddress?.addressCountry || null,
});

export const ashby: Connector = {
  source: 'ashby',
  coverage: 'complete',
  pace: { site: 'api.ashbyhq.com', intervalMs: 350 },

  async findName(board, http) {
    return nameFromPage(await http.getText(`https://jobs.ashbyhq.com/${encodeURIComponent(board)}`));
  },

  async read({ board, company }, http, { etag } = {}) {
    const url = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(board)}?includeCompensation=true`;
    const answer = await http.get(url, { etag });
    const { jobs } = z.object({ jobs: z.array(z.unknown()) }).parse(JSON.parse(answer.body));

    const feed = readEach(jobs, jobSchema, (job) => {
      // Unlisted jobs are shared by direct link only. The employer chose not to publish them.
      if (job.isListed === false) return null;
      return {
        externalId: job.id,
        title: job.title,
        company: company ?? nameFromSlug(board),
        url: job.jobUrl,
        applyUrl: job.applyUrl,
        locations: [
          place(job.location, job.address),
          ...(job.secondaryLocations ?? []).map((other) => place(other.location, other.address)),
        ],
        workMode: toWorkMode(job.workplaceType) ?? (job.isRemote ? 'remote' : null),
        department: job.department,
        employmentType: job.employmentType,
        salary: salaryOf(job),
        descriptionHtml: job.descriptionHtml ?? '',
        postedAt: toIso(job.publishedAt),
      };
    });
    return { ...feed, etag: answer.etag };
  },
};
