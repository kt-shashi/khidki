import { liveCheckFor, readRole, type Category } from '@khidki/core';
import {
  creditFor,
  type Highlights,
  type JobCard,
  type ListedJob,
  type SalaryPeriod,
} from '@khidki/core/browser';
import type { Database } from './connection.ts';

export interface SourceStats {
  source: string;
  openJobs: number;
  boards: number;
  failingBoards: number;
  lastSuccessAt: string | null;
}

export interface Totals {
  openJobs: number;
  companies: number;
}

/**
 * Employers leave some postings up for years, and those are rarely still being
 * filled. Past this age a job is no longer shown, though the worker keeps it, in
 * case the employer posts it afresh.
 */
export const LISTED_FOR_DAYS = 180;

const DAY = 86_400_000;
/** An employer's page that could not be read for this long no longer vouches for its jobs. */
const TRUSTED_FOR = DAY;
const LISTED = 'jobs.closed_at IS NULL AND jobs.duplicate = 0 AND jobs.listed_at >= :oldest';

interface Row {
  row: number;
  id: string;
  title: string;
  company: string;
  slug: string;
  scope: JobCard['scope'];
  workMode: JobCard['workMode'];
  category: Category;
  level: JobCard['level'];
  minYears: number | null;
  maxYears: number | null;
  employmentType: JobCard['employmentType'];
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  salaryPeriod: SalaryPeriod | null;
  listedAt: string;
  postedAt: string | null;
  lastSeenAt: string;
  source: string;
  board: string;
  externalId: string;
  direct: number;
  url: string;
  applyUrl: string;
  skills: string;
  highlights: string;
}

/** Everything the site shows, read in one go: jobs that are open, listed once, and not too old. */
export class Catalogue {
  readonly #db: Database;
  readonly #oldest: string;

  constructor(db: Database, now = new Date()) {
    this.#db = db;
    this.#oldest = new Date(now.getTime() - LISTED_FOR_DAYS * DAY).toISOString();
  }

  /**
   * Every listed job, in the order lists show them: newest day first, and within
   * a day one job from each employer before anyone's second.
   */
  jobs(): ListedJob[] {
    const cities = this.#cities();
    const rows = this.#db
      .prepare(
        `SELECT jobs.row, jobs.id, jobs.title, companies.name AS company, companies.slug,
           jobs.scope, jobs.work_mode AS workMode, jobs.category, jobs.level,
           jobs.min_years AS minYears, jobs.max_years AS maxYears, jobs.employment_type AS employmentType,
           jobs.salary_min AS salaryMin, jobs.salary_max AS salaryMax,
           jobs.salary_currency AS salaryCurrency, jobs.salary_period AS salaryPeriod,
           jobs.listed_at AS listedAt, jobs.posted_at AS postedAt, jobs.last_seen_at AS lastSeenAt,
           jobs.source, jobs.board, jobs.external_id AS externalId, jobs.direct, job_details.url, job_details.apply_url AS applyUrl,
           job_details.skills, job_details.highlights
         FROM jobs JOIN companies ON companies.row = jobs.company JOIN job_details ON job_details.job = jobs.row
         WHERE ${LISTED} ORDER BY jobs.listed_day DESC, jobs.turn, jobs.listed_at DESC, jobs.row DESC`,
      )
      .all({ oldest: this.#oldest }) as unknown as Row[];
    const trustedSince = this.#lastRead() - TRUSTED_FOR;
    return rows.map((row) => toListedJob(row, cities.get(row.row) ?? [], trustedSince));
  }

  totals(): Totals {
    const row = this.#db
      .prepare(
        `SELECT count(*) AS openJobs, count(DISTINCT jobs.company) AS companies FROM jobs WHERE ${LISTED}`,
      )
      .get({ oldest: this.#oldest });
    return { ...row } as unknown as Totals;
  }

  sources(): SourceStats[] {
    const rows = this.#db
      .prepare(
        `SELECT source, count(*) AS boards, sum(failures > 0) AS failingBoards,
           max(last_success_at) AS lastSuccessAt,
           (SELECT count(*) FROM jobs WHERE jobs.source = boards.source AND ${LISTED}) AS openJobs
         FROM boards GROUP BY source ORDER BY openJobs DESC`,
      )
      .all({ oldest: this.#oldest });
    return rows.map((row) => ({ ...row })) as unknown as SourceStats[];
  }

  /** When any feed was last read. Measured from here, a pause in reading does not make every job suspect. */
  #lastRead(): number {
    const row = this.#db.prepare('SELECT max(last_success_at) AS at FROM boards').get();
    return Date.parse((row?.['at'] as string | null) ?? '') || 0;
  }

  #cities(): Map<number, string[]> {
    const cities = new Map<number, string[]>();
    for (const { job, city } of this.#db.prepare('SELECT job, city FROM job_cities').iterate()) {
      const known = cities.get(job as number);
      if (known) known.push(city as string);
      else cities.set(job as number, [city as string]);
    }
    return cities;
  }
}

function toListedJob(row: Row, cities: string[], trustedSince: number): ListedJob {
  const skills = JSON.parse(row.skills) as string[];
  const { salaryMin, salaryMax, salaryCurrency, salaryPeriod } = row;
  return {
    id: row.id,
    title: row.title,
    company: { name: row.company, slug: row.slug },
    scope: row.scope,
    workMode: row.workMode,
    cities,
    // Worked out here and not stored, so that better rules apply at once to every job.
    role: readRole(row.title, skills, row.category),
    level: row.level,
    minYears: row.minYears,
    maxYears: row.maxYears,
    employmentType: row.employmentType,
    salary:
      salaryCurrency && salaryPeriod
        ? { min: salaryMin, max: salaryMax, currency: salaryCurrency, period: salaryPeriod }
        : null,
    skills,
    listedAt: Date.parse(row.listedAt),
    dateIsStated: row.postedAt !== null,
    credit: creditFor(row.source),
    verified: row.direct === 1 && Date.parse(row.lastSeenAt) >= trustedSince,
    liveCheck: liveCheckFor(row),
    source: row.source,
    url: row.url,
    applyUrl: row.applyUrl,
    highlights: JSON.parse(row.highlights) as Highlights,
    lastSeenAt: row.lastSeenAt,
  };
}
