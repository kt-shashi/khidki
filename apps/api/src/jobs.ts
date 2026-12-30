import {
  LIVE_CHECK_ORIGINS,
  askWhetherOpen,
  findCity,
  roleName,
  type Answer,
  type JobCard,
} from '@khidki/core';
import { JobIndex, jobPath, unpackJobs, type SearchFile } from '@khidki/search';
import { readJobPage } from './job-page.ts';
import type { Query } from './query.ts';

/** The site is rebuilt a few times a day, so asking more often gains nothing. */
const FRESH_FOR_MS = 30 * 60_000;
const PATIENCE_MS = 30_000;

/** A job as the API gives it: facts in plain words, and its page on Khidki. */
export interface ApiJob {
  id: string;
  title: string;
  company: string;
  role: string;
  roleName: string;
  places: string[];
  workMode: JobCard['workMode'];
  scope: JobCard['scope'];
  level: JobCard['level'];
  years: { min: number | null; max: number | null };
  employmentType: JobCard['employmentType'];
  salary: JobCard['salary'];
  skills: string[];
  listedAt: string;
  page: string;
}

export interface JobDetails extends ApiJob {
  /** What the employer's hiring system said just now. "unknown" means it gave no clear answer. */
  open: Answer;
  /** Left out once the job has closed. */
  applyUrl: string | null;
}

export interface Found {
  total: number;
  page: number;
  pages: number;
  /** When Khidki last read the employers' pages. */
  readAt: string | null;
  jobs: ApiJob[];
}

interface Loaded {
  index: JobIndex;
  readAt: string | null;
  at: number;
}

/**
 * Jobs from the public site. Only those that an employer's own hiring system
 * vouches for: some job boards do not allow theirs to be passed on.
 */
export class Jobs {
  readonly #site: string;
  readonly #fetch: typeof fetch;
  #loading: Promise<Loaded> | undefined;
  #loaded: Loaded | undefined;

  constructor(site: string, ask: typeof fetch = fetch) {
    this.#site = site.replace(/\/+$/, '');
    this.#fetch = ask;
  }

  async search({ filters, page, size }: Query): Promise<Found> {
    const { index, readAt } = await this.#load();
    const found = index.search({ ...filters, unverified: undefined }, { number: page, size });
    return {
      total: found.total,
      page,
      pages: Math.ceil(found.total / size),
      readAt,
      jobs: found.jobs.map((job) => this.#describe(job)),
    };
  }

  /** One job with its link to apply, after asking the employer's system whether it is still open. */
  async get(id: string): Promise<JobDetails | null> {
    const { index } = await this.#load();
    const job = index.find(id);
    if (!job?.verified) return null;
    const answer = await this.#ask(this.#site + jobPath(job));
    if (answer.status === 404) return null;
    const details = answer.ok ? readJobPage(await answer.text()) : null;
    if (!details) throw new Error(`The page of this job could not be read (HTTP ${answer.status}).`);

    const { applyUrl, check } = details;
    const known = check && LIVE_CHECK_ORIGINS.includes(new URL(check.url).origin);
    const open = known ? await askWhetherOpen(check.url, check.find, this.#fetch) : 'unknown';
    return { ...this.#describe(job), open, applyUrl: open === 'closed' ? null : applyUrl };
  }

  async places(): Promise<{ place: string; jobs: number }[]> {
    const { index } = await this.#load();
    return index.countByMarket({}).map(({ market, jobs }) => ({ place: market, jobs }));
  }

  #describe(job: JobCard): ApiJob {
    return {
      id: job.id,
      title: job.title,
      company: job.company.name,
      role: job.role,
      roleName: roleName(job.role),
      places: job.cities.map((city) => findCity(city)?.name ?? city),
      workMode: job.workMode,
      scope: job.scope,
      level: job.level,
      years: { min: job.minYears, max: job.maxYears },
      employmentType: job.employmentType,
      salary: job.salary,
      skills: job.skills,
      listedAt: new Date(job.listedAt).toISOString(),
      page: this.#site + jobPath(job),
    };
  }

  #ask(url: string): Promise<Response> {
    return this.#fetch(url, {
      headers: { 'user-agent': 'khidki-api/0.1' },
      signal: AbortSignal.timeout(PATIENCE_MS),
    });
  }

  /** Several questions at once share one download, and an old list is better than none. */
  async #load(): Promise<Loaded> {
    if (this.#loaded && Date.now() - this.#loaded.at < FRESH_FOR_MS) return this.#loaded;
    this.#loading ??= this.#download().finally(() => (this.#loading = undefined));
    try {
      this.#loaded = await this.#loading;
    } catch (error) {
      if (!this.#loaded) throw error;
    }
    return this.#loaded;
  }

  async #download(): Promise<Loaded> {
    const response = await this.#ask(`${this.#site}/search-index.json`);
    if (!response.ok)
      throw new Error(`${this.#site} did not give its list of jobs (HTTP ${response.status}).`);
    const file = (await response.json()) as SearchFile;
    return { index: new JobIndex(unpackJobs(file)), readAt: file.checkedAt, at: Date.now() };
  }
}
