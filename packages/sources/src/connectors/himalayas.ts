import type { SalaryPeriod } from '@khidki/core';
import { z } from 'zod';
import type { Connector, Feed } from '../connector.ts';
import { readEach, toIso } from './parsing.ts';

const jobSchema = z.object({
  guid: z.string(),
  title: z.string(),
  companyName: z.string(),
  applicationLink: z.string(),
  employmentType: z.string().nullish(),
  minSalary: z.number().nullish(),
  maxSalary: z.number().nullish(),
  currency: z.string().nullish(),
  salaryPeriod: z.string().nullish(),
  locationRestrictions: z.array(z.string()).nullish(),
  parentCategories: z.array(z.string()).nullish(),
  description: z.string().nullish(),
  pubDate: z.number().nullish(),
  expiryDate: z.number().nullish(),
});

const PERIODS: Record<string, SalaryPeriod> = { annual: 'year', monthly: 'month', hourly: 'hour' };

/** 20 jobs a page. This reaches back far enough for a daily run without walking the whole archive. */
const MOST_PAGES = 100;

/**
 * Remote jobs that Himalayas marks as open to India.
 *
 * Its API terms allow showing them on your own site, as long as Himalayas is
 * credited, its apply link is kept, and the jobs are not passed on.
 */
export const himalayas: Connector = {
  source: 'himalayas',
  coverage: 'recent',
  pace: { site: 'himalayas.app', intervalMs: 1_200 },

  async read(_board, http, { brief = false } = {}) {
    const feed: Feed = { size: 0, jobs: [] };
    for (let page = 1; page <= (brief ? 1 : MOST_PAGES); page++) {
      const url = `https://himalayas.app/jobs/api/search?country=IN&sort=recent&page=${page}`;
      const { jobs } = z.object({ jobs: z.array(z.unknown()) }).parse(await http.getJson(url));
      if (jobs.length === 0) break;

      const read = readEach(jobs, jobSchema, (job) => ({
        externalId: job.guid,
        title: job.title,
        company: job.companyName,
        url: job.guid,
        applyUrl: job.applicationLink,
        workMode: 'remote',
        // An empty list means the job has no location limits.
        remoteRegions: job.locationRestrictions?.length ? job.locationRestrictions : ['Worldwide'],
        department: job.parentCategories?.[0],
        employmentType: job.employmentType,
        salary:
          job.currency && (job.minSalary || job.maxSalary)
            ? {
                min: job.minSalary || null,
                max: job.maxSalary || null,
                currency: job.currency,
                period: PERIODS[job.salaryPeriod ?? ''] ?? 'year',
              }
            : null,
        descriptionHtml: job.description ?? '',
        postedAt: toIso(job.pubDate),
        expiresAt: toIso(job.expiryDate),
      }));
      feed.size += read.size;
      feed.jobs.push(...read.jobs);
    }
    // Results can shift between pages while they are being read.
    feed.jobs = [...new Map(feed.jobs.map((job) => [job.externalId, job])).values()];
    return feed;
  },
};
