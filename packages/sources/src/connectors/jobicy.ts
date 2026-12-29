import type { SalaryPeriod } from '@khidki/core';
import { z } from 'zod';
import type { Connector, Feed } from '../connector.ts';
import { readEach, toIso } from './parsing.ts';

const jobSchema = z.object({
  id: z.number(),
  url: z.string(),
  jobTitle: z.string(),
  companyName: z.string(),
  jobGeo: z.string().nullish(),
  jobIndustry: z.array(z.string()).nullish(),
  jobType: z.array(z.string()).nullish(),
  jobDescription: z.string().nullish(),
  pubDate: z.string().nullish(),
  expiryDate: z.string().nullish(),
  salaryMin: z.number().nullish(),
  salaryMax: z.number().nullish(),
  salaryCurrency: z.string().nullish(),
  salaryPeriod: z.string().nullish(),
});

const PERIODS: Record<string, SalaryPeriod> = { yearly: 'year', monthly: 'month', hourly: 'hour' };
const MOST_PAGES = 20;

/**
 * Remote jobs from the last week that Jobicy marks as open to India or to
 * anyone. Its terms ask for a visible credit and for its own links to be used.
 */
export const jobicy: Connector = {
  source: 'jobicy',
  coverage: 'recent',
  pace: { site: 'jobicy.com', intervalMs: 1_000 },

  async read(_board, http, { brief = false } = {}) {
    const feed: Feed = { size: 0, jobs: [] };
    let cursor: string | null | undefined;
    for (let page = 1; page <= (brief ? 1 : MOST_PAGES); page++) {
      const query = new URLSearchParams({ count: '100', geo: 'india,anywhere' });
      if (cursor) query.set('cursor', cursor);
      const answer = z
        .object({ jobs: z.array(z.unknown()), nextCursor: z.string().nullish() })
        .parse(await http.getJson(`https://jobicy.com/api/jobs?${query.toString()}`));

      const read = readEach(answer.jobs, jobSchema, (job) => ({
        externalId: String(job.id),
        title: job.jobTitle,
        company: job.companyName,
        url: job.url,
        workMode: 'remote',
        remoteRegions: (job.jobGeo ?? '')
          .split(',')
          .map((region) => region.trim())
          .filter(Boolean),
        department: job.jobIndustry?.[0],
        employmentType: job.jobType?.[0],
        salary:
          job.salaryCurrency && (job.salaryMin || job.salaryMax)
            ? {
                min: job.salaryMin || null,
                max: job.salaryMax || null,
                currency: job.salaryCurrency,
                period: PERIODS[job.salaryPeriod ?? ''] ?? 'year',
              }
            : null,
        descriptionHtml: job.jobDescription ?? '',
        postedAt: toIso(job.pubDate),
        expiresAt: toIso(job.expiryDate),
      }));
      feed.size += read.size;
      feed.jobs.push(...read.jobs);
      cursor = answer.nextCursor;
      if (!cursor || answer.jobs.length === 0) break;
    }
    return feed;
  },
};
