import type { Database } from './connection.ts';

export interface CompanySummary {
  name: string;
  slug: string;
  openJobs: number;
}

export interface SiteStats {
  openJobs: number;
  companies: number;
  addedInLastDay: number;
  /** When a feed was last read successfully, or null before the first run. */
  lastCheckedAt: string | null;
}

export interface SourceStats {
  source: string;
  openJobs: number;
  boards: number;
  failingBoards: number;
  lastSuccessAt: string | null;
}

const DAY = 86_400_000;
const OPEN = 'closed_at IS NULL AND duplicate = 0';

/** Read-only views of the whole collection: employers, sources and totals. */
export class Directory {
  readonly #db: Database;

  constructor(db: Database) {
    this.#db = db;
  }

  companies(): CompanySummary[] {
    const rows = this.#db
      .prepare(
        `SELECT companies.name, companies.slug, count(*) AS openJobs
         FROM companies JOIN jobs ON jobs.company = companies.row
         WHERE ${OPEN} GROUP BY companies.row ORDER BY companies.name COLLATE NOCASE`,
      )
      .all();
    return rows.map((row) => ({ ...row })) as unknown as CompanySummary[];
  }

  company(slug: string): CompanySummary | null {
    const row = this.#db
      .prepare(
        `SELECT name, slug, (SELECT count(*) FROM jobs WHERE company = companies.row AND ${OPEN}) AS openJobs
         FROM companies WHERE slug = ?`,
      )
      .get(slug);
    return row ? ({ ...row } as unknown as CompanySummary) : null;
  }

  stats(now = new Date()): SiteStats {
    const row = this.#db
      .prepare(
        `SELECT count(*) AS openJobs, count(DISTINCT company) AS companies,
           coalesce(sum(listed_at >= ?), 0) AS addedInLastDay,
           (SELECT max(last_success_at) FROM boards) AS lastCheckedAt
         FROM jobs WHERE ${OPEN}`,
      )
      .get(new Date(now.getTime() - DAY).toISOString());
    return { ...row } as unknown as SiteStats;
  }

  /**
   * Open jobs that search engines may list: employers' own postings only. Job
   * boards share theirs on the condition that they are not passed on.
   */
  indexableJobs(): { id: string; title: string; company: { name: string }; listedAt: string }[] {
    const rows = this.#db
      .prepare(
        `SELECT jobs.id, jobs.title, jobs.listed_at AS listedAt, companies.name AS company
         FROM jobs JOIN companies ON companies.row = jobs.company
         WHERE ${OPEN} AND direct = 1 ORDER BY jobs.listed_at DESC`,
      )
      .all() as { id: string; title: string; listedAt: string; company: string }[];
    return rows.map(({ company, ...job }) => ({ ...job, company: { name: company } }));
  }

  sources(): SourceStats[] {
    const rows = this.#db
      .prepare(
        `SELECT source, count(*) AS boards, sum(failures > 0) AS failingBoards,
           max(last_success_at) AS lastSuccessAt,
           (SELECT count(*) FROM jobs WHERE jobs.source = boards.source AND ${OPEN}) AS openJobs
         FROM boards GROUP BY source ORDER BY openJobs DESC`,
      )
      .all();
    return rows.map((row) => ({ ...row })) as unknown as SourceStats[];
  }
}
