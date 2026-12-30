import { z } from 'zod';
import type { Connector, Feed } from '../connector.ts';
import { readEach, toIso } from './parsing.ts';

const jobSchema = z.object({
  id: z.union([z.string(), z.number()]),
  title: z.string(),
  company: z.object({ display_name: z.string() }),
  redirect_url: z.string(),
  /** From the country down: India, Karnataka, Bangalore. */
  location: z.object({ area: z.array(z.string()) }).nullish(),
  category: z.object({ label: z.string() }).nullish(),
  /** The first 500 characters of the posting, as plain text. */
  description: z.string().nullish(),
  created: z.string().nullish(),
  salary_min: z.number().nullish(),
  salary_max: z.number().nullish(),
  salary_is_predicted: z.union([z.string(), z.number()]).nullish(),
  contract_time: z.string().nullish(),
  contract_type: z.string().nullish(),
});

const PAGE_SIZE = 50;
/** Eight requests a run and three runs a day come to 24, because a free key allows few calls. */
const MOST_PAGES = 8;

const escapeHtml = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

/**
 * The newest jobs in India on Adzuna, through its official API.
 *
 * Its terms allow showing them on a free, public site that names Adzuna beside
 * each one and keeps its links. They do not allow publishing counts of them.
 */
export const adzuna: Connector = {
  source: 'adzuna',
  coverage: 'recent',
  // It does not say when a job closes, and asks for closed ones to be removed. So none stays for long.
  lifetimeDays: 7,
  pace: { site: 'api.adzuna.com', intervalMs: 2_500 },
  key: { site: 'api.adzuna.com', settings: { app_id: 'ADZUNA_APP_ID', app_key: 'ADZUNA_APP_KEY' } },

  async read(_board, http, { brief = false } = {}) {
    const feed: Feed = { size: 0, jobs: [] };
    for (let page = 1; page <= (brief ? 1 : MOST_PAGES); page++) {
      const url = `https://api.adzuna.com/v1/api/jobs/in/search/${page}?results_per_page=${PAGE_SIZE}&sort_by=date&max_days_old=7`;
      const { results } = z.object({ results: z.array(z.unknown()) }).parse(await http.getJson(url));

      const read = readEach(results, jobSchema, (job) => ({
        externalId: String(job.id),
        title: job.title,
        company: job.company.display_name,
        url: job.redirect_url,
        locations: [{ text: job.location?.area.slice(1).reverse().join(', ') || 'India', country: 'India' }],
        department: job.category?.label,
        employmentType: job.contract_type === 'contract' ? 'contract' : job.contract_time?.replace('_', '-'),
        // A predicted salary is Adzuna's guess. Khidki shows only what an employer states.
        salary:
          String(job.salary_is_predicted) !== '1' && (job.salary_min || job.salary_max)
            ? { min: job.salary_min || null, max: job.salary_max || null, currency: 'INR', period: 'year' }
            : null,
        descriptionHtml: `<p>${escapeHtml(job.description ?? '')}</p>`,
        // The time is Indian, though it is marked as UTC. Taken at its word, new jobs would lie in the future.
        postedAt: toIso(job.created?.replace(/Z$/, '+05:30')),
      }));
      feed.size += read.size;
      feed.jobs.push(...read.jobs);
      if (results.length < PAGE_SIZE) break;
    }
    // New jobs push others onto the next page while the list is being read.
    feed.jobs = [...new Map(feed.jobs.map((job) => [job.externalId, job])).values()];
    return feed;
  },
};
