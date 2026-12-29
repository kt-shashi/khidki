import {
  citiesInMarket,
  expandQuery,
  findCity,
  marketOf,
  type Category,
  type EmploymentType,
  type Highlights,
  type Level,
  type Salary,
  type SalaryPeriod,
  type Scope,
  type WorkMode,
} from '@khidki/core';
import type { Database } from './connection.ts';

export interface JobFilters {
  query?: string;
  /** A city or a metro region, such as "pune" or "delhi-ncr". */
  market?: string;
  workMode?: WorkMode;
  level?: Level;
  category?: Category;
  company?: string;
  postedWithinDays?: number;
}

export interface JobSummary {
  id: string;
  title: string;
  company: { name: string; slug: string };
  scope: Scope;
  workMode: WorkMode;
  /** City names, ready to show. */
  cities: string[];
  minYears: number | null;
  maxYears: number | null;
  level: Level | null;
  employmentType: EmploymentType | null;
  salary: Salary | null;
  /** ISO timestamp the listing is sorted by. */
  listedAt: string;
  /** False when the source gives no date and `listedAt` is when Khidki first saw the job. */
  dateIsStated: boolean;
}

export interface JobDetail extends JobSummary {
  source: string;
  board: string;
  url: string;
  applyUrl: string;
  category: Category;
  skills: string[];
  highlights: Highlights;
  lastSeenAt: string;
  closedAt: string | null;
}

export interface JobPage {
  jobs: JobSummary[];
  total: number;
}

type Row = Record<string, string | number | null>;
type Value = string | number;
interface Condition {
  sql: string;
  values: Value[];
}

const DAY = 86_400_000;

const OPEN = 'jobs.closed_at IS NULL AND jobs.duplicate = 0';

const SUMMARY = `
  jobs.id, jobs.title, jobs.scope, jobs.work_mode, jobs.level, jobs.min_years, jobs.max_years,
  jobs.employment_type, jobs.salary_min, jobs.salary_max, jobs.salary_currency, jobs.salary_period,
  jobs.posted_at, jobs.listed_at, companies.name AS company_name, companies.slug AS company_slug,
  (SELECT group_concat(city, ',') FROM job_cities WHERE job = jobs.row) AS cities`;

const DETAIL = `${SUMMARY},
  jobs.source, jobs.board, jobs.url, jobs.apply_url, jobs.category, jobs.skills, jobs.highlights,
  jobs.last_seen_at, jobs.closed_at`;

const FROM = 'jobs JOIN companies ON companies.row = jobs.company';

/** Words that say nothing about which job someone wants. */
const FILLER = new Set([
  'job',
  'jobs',
  'vacancy',
  'vacancies',
  'opening',
  'openings',
  'in',
  'at',
  'for',
  'the',
  'a',
  'and',
  'or',
  'of',
  'near',
  'me',
  'india',
]);

/**
 * Build a full-text query. Every term must match, and any spelling of a term
 * will do. Words match whole, so "java" does not bring up JavaScript.
 */
export function toTextQuery(query: string): string | null {
  const terms = expandQuery(query).filter((term) => !FILLER.has(term[0] ?? ''));
  if (terms.length === 0) return null;
  return terms
    .map((spellings) => `(${spellings.map((word) => `"${word.replaceAll('"', '')}"`).join(' OR ')})`)
    .join(' AND ');
}

function toConditions(filters: JobFilters, now: Date): Condition[] {
  const conditions: Condition[] = [];
  const where = (sql: string, ...values: Value[]) => conditions.push({ sql, values });

  if (filters.market) {
    const cities = citiesInMarket(filters.market);
    const slugs = cities.length > 0 ? cities : [filters.market];
    where(
      `jobs.row IN (SELECT job FROM job_cities WHERE city IN (${slugs.map(() => '?').join(', ')}))`,
      ...slugs,
    );
  }
  if (filters.workMode) where('jobs.work_mode = ?', filters.workMode);
  if (filters.level) where('jobs.level = ?', filters.level);
  if (filters.category) where('jobs.category = ?', filters.category);
  if (filters.company) where('companies.slug = ?', filters.company);
  if (filters.postedWithinDays) {
    where('jobs.listed_at >= ?', new Date(now.getTime() - filters.postedWithinDays * DAY).toISOString());
  }
  return conditions;
}

export class JobSearch {
  readonly #db: Database;

  constructor(db: Database) {
    this.#db = db;
  }

  search(filters: JobFilters, page: { number: number; size: number }, now = new Date()): JobPage {
    const { from, where, values, textQuery } = this.#scope(filters, now);
    const { total } = this.#db
      .prepare(`SELECT count(*) AS total FROM ${from} WHERE ${where}`)
      .get(...values) as {
      total: number;
    };

    // Text matches are weighted towards the title, then fade as a posting ages:
    // a perfect match from last month should not hide a good one from today.
    const order = textQuery
      ? `bm25(jobs_text, 10.0, 6.0, 3.0, 1.0)
         / (1.0 + max(0, julianday(?) - julianday(jobs.listed_at)) / 21.0), jobs.listed_at DESC, jobs.row DESC`
      : 'jobs.listed_day DESC, jobs.turn, jobs.listed_at DESC, jobs.row DESC';
    const rows = this.#db
      .prepare(`SELECT ${SUMMARY} FROM ${from} WHERE ${where} ORDER BY ${order} LIMIT ? OFFSET ?`)
      .all(
        ...values,
        ...(textQuery ? [now.toISOString()] : []),
        page.size,
        (Math.max(1, page.number) - 1) * page.size,
      );
    return { jobs: (rows as Row[]).map(toSummary), total };
  }

  /** How many open jobs each market has under the other filters, largest first. */
  countByMarket(filters: JobFilters, now = new Date()): { market: string; jobs: number }[] {
    const { from, where, values } = this.#scope({ ...filters, market: undefined }, now);
    const rows = this.#db
      .prepare(
        `SELECT job_cities.city, jobs.row AS job
         FROM ${from} JOIN job_cities ON job_cities.job = jobs.row WHERE ${where}`,
      )
      .all(...values) as { city: string; job: number }[];

    // One job in both Noida and Gurugram is still one job in Delhi NCR.
    const markets = new Map<string, Set<number>>();
    for (const { city: slug, job } of rows) {
      const city = findCity(slug);
      if (!city) continue;
      const market = marketOf(city);
      markets.set(market, (markets.get(market) ?? new Set()).add(job));
    }
    return [...markets]
      .map(([market, jobs]) => ({ market, jobs: jobs.size }))
      .sort((a, b) => b.jobs - a.jobs || a.market.localeCompare(b.market));
  }

  find(id: string): JobDetail | null {
    const row = this.#db.prepare(`SELECT ${DETAIL} FROM ${FROM} WHERE jobs.id = ?`).get(id);
    return row ? toDetail(row as Row) : null;
  }

  /** Open jobs of the same kind, nearest in seniority and place, from other employers. */
  similarTo(job: JobDetail, limit: number): JobSummary[] {
    const rows = this.#db
      .prepare(
        `SELECT ${SUMMARY} FROM ${FROM}
         WHERE ${OPEN} AND jobs.category = :category AND companies.slug <> :company
         ORDER BY
           (jobs.level IS :level) * 2 + (jobs.work_mode = :workMode)
           + 2 * EXISTS (
               SELECT 1 FROM job_cities AS theirs JOIN job_cities AS ours ON ours.city = theirs.city
               WHERE theirs.job = jobs.row AND ours.job = (SELECT row FROM jobs WHERE id = :id)
             ) DESC,
           jobs.listed_at DESC
         LIMIT :limit`,
      )
      .all({
        category: job.category,
        company: job.company.slug,
        level: job.level,
        workMode: job.workMode,
        id: job.id,
        limit,
      });
    return (rows as Row[]).map(toSummary);
  }

  #scope(filters: JobFilters, now: Date) {
    const textQuery = filters.query ? toTextQuery(filters.query) : null;
    const conditions = toConditions(filters, now);
    if (textQuery) conditions.unshift({ sql: 'jobs_text MATCH ?', values: [textQuery] });
    return {
      textQuery,
      from: textQuery
        ? `jobs_text JOIN jobs ON jobs.row = jobs_text.rowid JOIN companies ON companies.row = jobs.company`
        : FROM,
      where: [OPEN, ...conditions.map(({ sql }) => sql)].join(' AND '),
      values: conditions.flatMap(({ values }) => values),
    };
  }
}

function toSalary(row: Row): Salary | null {
  if (row['salary_currency'] == null || row['salary_period'] == null) return null;
  return {
    min: row['salary_min'] as number | null,
    max: row['salary_max'] as number | null,
    currency: row['salary_currency'] as string,
    period: row['salary_period'] as SalaryPeriod,
  };
}

function toSummary(row: Row): JobSummary {
  const slugs = row['cities'] ? String(row['cities']).split(',') : [];
  return {
    id: row['id'] as string,
    title: row['title'] as string,
    company: { name: row['company_name'] as string, slug: row['company_slug'] as string },
    scope: row['scope'] as Scope,
    workMode: row['work_mode'] as WorkMode,
    cities: slugs.map((slug) => findCity(slug)?.name ?? slug),
    minYears: row['min_years'] as number | null,
    maxYears: row['max_years'] as number | null,
    level: row['level'] as Level | null,
    employmentType: row['employment_type'] as EmploymentType | null,
    salary: toSalary(row),
    listedAt: row['listed_at'] as string,
    dateIsStated: row['posted_at'] !== null,
  };
}

function toDetail(row: Row): JobDetail {
  return {
    ...toSummary(row),
    source: row['source'] as string,
    board: row['board'] as string,
    url: row['url'] as string,
    applyUrl: row['apply_url'] as string,
    category: row['category'] as Category,
    skills: JSON.parse(row['skills'] as string) as string[],
    highlights: JSON.parse(row['highlights'] as string) as Highlights,
    lastSeenAt: row['last_seen_at'] as string,
    closedAt: row['closed_at'] as string | null,
  };
}
