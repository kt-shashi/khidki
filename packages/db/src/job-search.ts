import {
  expandQuery,
  findCity,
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
  jobs.row, jobs.id, jobs.title, jobs.scope, jobs.work_mode, jobs.level, jobs.min_years, jobs.max_years,
  jobs.employment_type, jobs.salary_min, jobs.salary_max, jobs.salary_currency, jobs.salary_period,
  jobs.posted_at, jobs.listed_at, companies.name AS company_name, companies.slug AS company_slug,
  (SELECT group_concat(city, ',') FROM job_cities WHERE job = jobs.row) AS cities`;

const DETAIL = `${SUMMARY},
  jobs.source, jobs.board, jobs.category, jobs.last_seen_at, jobs.closed_at,
  job_details.url, job_details.apply_url, job_details.skills, job_details.highlights`;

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
  const conditions: Condition[] = [{ sql: OPEN, values: [] }];
  const where = (sql: string, ...values: Value[]) => conditions.push({ sql, values });

  if (filters.market) where('jobs.row IN (SELECT job FROM job_cities WHERE market = ?)', filters.market);
  if (filters.workMode) where('jobs.work_mode = ?', filters.workMode);
  if (filters.level) where('jobs.level = ?', filters.level);
  if (filters.category) where('jobs.category = ?', filters.category);
  if (filters.company) where('jobs.company = (SELECT row FROM companies WHERE slug = ?)', filters.company);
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
    const { matches, from, where, values, hasText } = this.#select(filters, now);
    const { total } = this.#db
      .prepare(`${matches} SELECT count(*) AS total FROM ${from} WHERE ${where}`)
      .get(...values) as { total: number };

    // Text matches fade as a posting ages: a perfect match from last month
    // should not hide a good one from today.
    const order = hasText
      ? `matched.score / (1.0 + max(0, julianday(?) - julianday(jobs.listed_at)) / 21.0),
         jobs.listed_at DESC, jobs.row DESC`
      : 'jobs.listed_day DESC, jobs.turn, jobs.listed_at DESC, jobs.row DESC';
    const rows = this.#db
      .prepare(`${matches} SELECT jobs.row FROM ${from} WHERE ${where} ORDER BY ${order} LIMIT ? OFFSET ?`)
      .all(
        ...values,
        ...(hasText ? [now.toISOString()] : []),
        page.size,
        (Math.max(1, page.number) - 1) * page.size,
      );
    return { jobs: this.#summaries(rows), total };
  }

  /** How many open jobs each market has under the other filters, largest first. */
  countByMarket(filters: JobFilters, now = new Date()): { market: string; jobs: number }[] {
    const { matches, from, where, values } = this.#select({ ...filters, market: undefined }, now);
    // One job in both Noida and Gurugram is still one job in Delhi NCR.
    const rows = this.#db
      .prepare(
        `${matches} SELECT job_cities.market, count(DISTINCT jobs.row) AS jobs
         FROM ${from} JOIN job_cities ON job_cities.job = jobs.row WHERE ${where}
         GROUP BY job_cities.market ORDER BY jobs DESC, job_cities.market`,
      )
      .all(...values) as { market: string; jobs: number }[];
    return rows.map(({ market, jobs }) => ({ market, jobs }));
  }

  find(id: string): JobDetail | null {
    const row = this.#db
      .prepare(
        `SELECT ${DETAIL} FROM jobs JOIN companies ON companies.row = jobs.company
         JOIN job_details ON job_details.job = jobs.row WHERE jobs.id = ?`,
      )
      .get(id);
    return row ? toDetail(row as Row) : null;
  }

  /** Open jobs of the same kind, nearest in seniority and place, from other employers. */
  similarTo(job: JobDetail, limit: number): JobSummary[] {
    const rows = this.#db
      .prepare(
        `WITH here AS MATERIALIZED (
           SELECT DISTINCT theirs.job FROM job_cities AS ours
           JOIN job_cities AS theirs ON theirs.market = ours.market
           WHERE ours.job = (SELECT row FROM jobs WHERE id = :id)
         )
         SELECT jobs.row FROM jobs
         WHERE ${OPEN} AND jobs.category = :category
           AND jobs.company <> (SELECT row FROM companies WHERE slug = :company)
         ORDER BY
           (jobs.level IS :level) * 2 + (jobs.work_mode = :workMode) + (jobs.row IN here) * 2 DESC,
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
    return this.#summaries(rows);
  }

  /**
   * The parts of a query that picks jobs. Text is matched once, before anything
   * else: left to itself, SQLite may repeat the match for every row it joins.
   */
  #select(filters: JobFilters, now: Date) {
    const text = filters.query ? toTextQuery(filters.query) : null;
    const conditions = toConditions(filters, now);
    return {
      hasText: text !== null,
      matches: text
        ? `WITH matched AS MATERIALIZED (
             SELECT rowid AS row, bm25(jobs_text, 10.0, 6.0, 3.0, 1.0) AS score
             FROM jobs_text WHERE jobs_text MATCH ?
           )`
        : '',
      from: text ? 'matched CROSS JOIN jobs ON jobs.row = matched.row' : 'jobs',
      where: conditions.map(({ sql }) => sql).join(' AND '),
      values: [...(text ? [text] : []), ...conditions.flatMap(({ values }) => values)],
    };
  }

  /** Load what a list shows for the jobs already picked, in the order they were picked. */
  #summaries(picked: Record<string, unknown>[]): JobSummary[] {
    const order = picked.map(({ row }) => row as number);
    if (order.length === 0) return [];
    const loaded = this.#db
      .prepare(
        `SELECT ${SUMMARY} FROM jobs JOIN companies ON companies.row = jobs.company
         WHERE jobs.row IN (${order.map(() => '?').join(', ')})`,
      )
      .all(...order) as Row[];
    const byRow = new Map(loaded.map((row) => [row['row'], row]));
    return order
      .map((row) => byRow.get(row))
      .filter((row) => row !== undefined)
      .map(toSummary);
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
