import { companyKey, findCity, findSource, marketName, marketOf, slugify, type Job } from '@khidki/core';
import { transaction, type Database } from './connection.ts';

export interface BoardRead {
  source: string;
  board: string;
  /**
   * `complete` feeds list every open job, so a missing job has closed.
   * `recent` feeds list only the newest, so a missing job has just scrolled off.
   */
  coverage: 'complete' | 'recent';
  /** Every posting in the feed, including those not open to India. */
  feedSize: number;
  /** The postings that passed. */
  jobs: Job[];
  etag?: string | null;
  readAt: Date;
}

export interface SaveResult {
  added: number;
  updated: number;
  closed: number;
}

/** One empty answer may be a glitch at the source. Two in a row are believed. */
const EMPTY_READS_BEFORE_CLOSING = 2;
/** A job from a `recent` feed is assumed closed once it is this old. */
const RECENT_FEED_LIFETIME_DAYS = 30;
const DAY = 86_400_000;

const daysBefore = (date: Date, days: number) => new Date(date.getTime() - days * DAY).toISOString();

export class JobStore {
  readonly #db: Database;

  constructor(db: Database) {
    this.#db = db;
  }

  /** Save what one board lists now, and close what it no longer lists. */
  saveBoard(read: BoardRead): SaveResult {
    return transaction(this.#db, () => {
      const now = read.readAt.toISOString();
      let added = 0;
      const direct = findSource(read.source)?.kind === 'employer';
      for (const job of read.jobs) if (this.#saveJob(job, direct, now)) added++;

      const emptyReads = this.#countEmptyRead(read);
      const closed = this.#closeMissing(read, now, emptyReads);
      this.#db
        .prepare(
          `INSERT INTO boards (source, board, last_attempt_at, last_success_at, empty_reads, etag)
           VALUES (:source, :board, :now, :now, :emptyReads, :etag)
           ON CONFLICT DO UPDATE SET last_attempt_at = :now, last_success_at = :now, last_error = NULL,
             failures = 0, empty_reads = :emptyReads, etag = :etag`,
        )
        .run({ source: read.source, board: read.board, now, emptyReads, etag: read.etag ?? null });
      return { added, updated: read.jobs.length - added, closed };
    });
  }

  /** The version of a board that was last saved, if its source marks versions. */
  etagOf(source: string, board: string): string | null {
    const row = this.#db.prepare('SELECT etag FROM boards WHERE source = ? AND board = ?').get(source, board);
    return (row?.['etag'] as string | null | undefined) ?? null;
  }

  /** The source says nothing changed, so everything it lists is still open. */
  confirmBoard(source: string, board: string, at: Date): void {
    const now = at.toISOString();
    transaction(this.#db, () => {
      this.#db
        .prepare('UPDATE jobs SET last_seen_at = ? WHERE source = ? AND board = ? AND closed_at IS NULL')
        .run(now, source, board);
      this.#db
        .prepare(
          `UPDATE boards SET last_attempt_at = :now, last_success_at = :now, last_error = NULL, failures = 0
           WHERE source = :source AND board = :board`,
        )
        .run({ now, source, board });
    });
  }

  /** Record that a board could not be read. Its jobs stay as they are. */
  recordFailure(source: string, board: string, error: string, at: Date): void {
    this.#db
      .prepare(
        `INSERT INTO boards (source, board, last_attempt_at, last_error, failures)
         VALUES (:source, :board, :now, :error, 1)
         ON CONFLICT DO UPDATE SET last_attempt_at = :now, last_error = :error, failures = failures + 1`,
      )
      .run({ source, board, now: at.toISOString(), error: error.slice(0, 300) });
  }

  /**
   * When one role arrives from several places, list it once. The employer's
   * own posting wins over a copy on a job board.
   */
  markDuplicates(): number {
    const { changes } = this.#db
      .prepare(
        `WITH ranked AS (
           SELECT fingerprint, source, board,
             row_number() OVER (PARTITION BY fingerprint ORDER BY direct DESC, first_seen_at, row) AS place
           FROM jobs WHERE closed_at IS NULL
         ),
         judged AS (
           SELECT jobs.row, (jobs.source, jobs.board) <> (ranked.source, ranked.board) AS duplicate
           FROM jobs JOIN ranked ON ranked.fingerprint = jobs.fingerprint AND ranked.place = 1
           WHERE jobs.closed_at IS NULL
         )
         UPDATE jobs SET duplicate = judged.duplicate
         FROM judged WHERE judged.row = jobs.row AND jobs.duplicate <> judged.duplicate`,
      )
      .run();
    return Number(changes);
  }

  /**
   * Give each employer one place at the top of the day before anyone gets a
   * second, so that a company posting 200 jobs at once does not bury the rest.
   */
  shareTheDay(): void {
    this.#db.exec(
      `WITH ranked AS (
         SELECT row, row_number() OVER (PARTITION BY company, listed_day ORDER BY listed_at DESC, row DESC) AS place
         FROM jobs WHERE closed_at IS NULL AND duplicate = 0
       )
       UPDATE jobs SET turn = ranked.place FROM ranked WHERE ranked.row = jobs.row AND jobs.turn <> ranked.place`,
    );
  }

  /** Close jobs whose source said they would be over by now. */
  closeExpired(now: Date): number {
    const { changes } = this.#db
      .prepare('UPDATE jobs SET closed_at = :now WHERE closed_at IS NULL AND expires_at <= :now')
      .run({ now: now.toISOString() });
    return Number(changes);
  }

  /** Forget jobs that closed long ago, and employers with no jobs left. */
  purge(now: Date, closedForDays = 30): number {
    return transaction(this.#db, () => {
      const removed = this.#deleteWhere('closed_at < ?', daysBefore(now, closedForDays));
      this.#db.exec('DELETE FROM companies WHERE row NOT IN (SELECT company FROM jobs)');
      return removed;
    });
  }

  /** Honour a removal request at once, without waiting for the next read. */
  removeCompany(name: string): number {
    return transaction(this.#db, () =>
      this.#deleteWhere('company IN (SELECT row FROM companies WHERE key = ?)', companyKey(name)),
    );
  }

  removeSource(source: string): number {
    return transaction(this.#db, () => {
      this.#db.prepare('DELETE FROM boards WHERE source = ?').run(source);
      return this.#deleteWhere('source = ?', source);
    });
  }

  /** Drop the boards of a source that are no longer on the list, with their jobs. */
  retireBoards(source: string, listed: string[]): number {
    const names = JSON.stringify(listed);
    return transaction(this.#db, () => {
      const unlisted = 'source = ? AND board NOT IN (SELECT value FROM json_each(?))';
      this.#db.prepare(`DELETE FROM boards WHERE ${unlisted}`).run(source, names);
      return this.#deleteWhere(unlisted, source, names);
    });
  }

  /** Capitals are ignored: a request naming "Acme" must also remove "acme". */
  removeBoard(source: string, board: string): number {
    return transaction(this.#db, () => {
      this.#db.prepare('DELETE FROM boards WHERE source = ? AND board = ? COLLATE NOCASE').run(source, board);
      return this.#deleteWhere('source = ? AND board = ? COLLATE NOCASE', source, board);
    });
  }

  removeUrl(url: string): number {
    return transaction(this.#db, () =>
      this.#deleteWhere('row IN (SELECT job FROM job_details WHERE ? IN (url, apply_url))', url),
    );
  }

  /** Flush the write-ahead log, so the database is one self-contained file. */
  compact(): void {
    this.#db.exec("INSERT INTO jobs_text (jobs_text) VALUES ('optimize')");
    this.#db.exec('PRAGMA optimize; PRAGMA wal_checkpoint(TRUNCATE);');
  }

  #deleteWhere(condition: string, ...values: string[]): number {
    const rows = this.#db.prepare(`SELECT row FROM jobs WHERE ${condition}`).all(...values);
    const deleteText = this.#db.prepare('DELETE FROM jobs_text WHERE rowid = ?');
    const deleteJob = this.#db.prepare('DELETE FROM jobs WHERE row = ?');
    for (const { row } of rows as { row: number }[]) {
      deleteText.run(row);
      deleteJob.run(row);
    }
    return rows.length;
  }

  #companyRow(name: string): number {
    const key = companyKey(name);
    const known = this.#db.prepare('SELECT row FROM companies WHERE key = ?').get(key);
    if (known) return known['row'] as number;

    const base = slugify(name) || key;
    const taken = this.#db.prepare('SELECT 1 FROM companies WHERE slug = ?');
    let slug = base;
    for (let suffix = 2; taken.get(slug); suffix++) slug = `${base}-${suffix}`;
    return Number(
      this.#db.prepare('INSERT INTO companies (slug, key, name) VALUES (?, ?, ?)').run(slug, key, name)
        .lastInsertRowid,
    );
  }

  /** Returns true when the job was not known before. */
  #saveJob(job: Job, direct: boolean, now: string): boolean {
    const known = this.#db.prepare('SELECT row FROM jobs WHERE id = ?').get(job.id);
    const saved = this.#db
      .prepare(
        `INSERT INTO jobs (
           id, source, board, external_id, direct, company, title, scope, work_mode, category, level,
           min_years, max_years, employment_type, salary_min, salary_max, salary_currency, salary_period,
           posted_at, expires_at, first_seen_at, last_seen_at, fingerprint
         ) VALUES (
           :id, :source, :board, :externalId, :direct, :company, :title, :scope, :workMode, :category, :level,
           :minYears, :maxYears, :employmentType, :salaryMin, :salaryMax, :salaryCurrency, :salaryPeriod,
           :postedAt, :expiresAt, :now, :now, :fingerprint
         )
         ON CONFLICT (id) DO UPDATE SET
           direct = excluded.direct, company = excluded.company, title = excluded.title, scope = excluded.scope,
           work_mode = excluded.work_mode, category = excluded.category, level = excluded.level,
           min_years = excluded.min_years, max_years = excluded.max_years,
           employment_type = excluded.employment_type, salary_min = excluded.salary_min,
           salary_max = excluded.salary_max, salary_currency = excluded.salary_currency,
           salary_period = excluded.salary_period, posted_at = coalesce(excluded.posted_at, posted_at),
           expires_at = excluded.expires_at, last_seen_at = excluded.last_seen_at, closed_at = NULL,
           fingerprint = excluded.fingerprint
         RETURNING row`,
      )
      .get({
        id: job.id,
        source: job.source,
        board: job.board,
        externalId: job.externalId,
        direct: direct ? 1 : 0,
        company: this.#companyRow(job.company),
        title: job.title,
        scope: job.scope,
        workMode: job.workMode,
        category: job.category,
        level: job.level,
        minYears: job.minYears,
        maxYears: job.maxYears,
        employmentType: job.employmentType,
        salaryMin: job.salary?.min ?? null,
        salaryMax: job.salary?.max ?? null,
        salaryCurrency: job.salary?.currency ?? null,
        salaryPeriod: job.salary?.period ?? null,
        postedAt: job.postedAt,
        expiresAt: job.expiresAt,
        now,
        fingerprint: job.fingerprint,
      });
    const row = saved?.['row'] as number;

    this.#db
      .prepare('REPLACE INTO job_details (job, url, apply_url, skills, highlights) VALUES (?, ?, ?, ?, ?)')
      .run(row, job.url, job.applyUrl, JSON.stringify(job.skills), JSON.stringify(job.highlights));

    this.#db.prepare('DELETE FROM job_cities WHERE job = ?').run(row);
    const addCity = this.#db.prepare('INSERT INTO job_cities (job, city, market) VALUES (?, ?, ?)');
    for (const slug of job.cities) {
      const city = findCity(slug);
      addCity.run(row, slug, city ? marketOf(city) : slug);
    }

    this.#db.prepare('DELETE FROM jobs_text WHERE rowid = ?').run(row);
    this.#db
      .prepare('INSERT INTO jobs_text (rowid, title, company, skills, places) VALUES (?, ?, ?, ?, ?)')
      .run(row, job.title, job.company, job.skills.join(' | '), placeWords(job));
    return !known;
  }

  #countEmptyRead(read: BoardRead): number {
    if (read.feedSize > 0) return 0;
    const before = this.#db
      .prepare('SELECT empty_reads FROM boards WHERE source = ? AND board = ?')
      .get(read.source, read.board);
    return ((before?.['empty_reads'] as number | undefined) ?? 0) + 1;
  }

  #closeMissing(read: BoardRead, now: string, emptyReads: number): number {
    if (read.coverage === 'complete') {
      if (emptyReads > 0 && emptyReads < EMPTY_READS_BEFORE_CLOSING) return 0;
      return Number(
        this.#db
          .prepare(
            `UPDATE jobs SET closed_at = :now
             WHERE source = :source AND board = :board AND closed_at IS NULL AND last_seen_at < :now`,
          )
          .run({ now, source: read.source, board: read.board }).changes,
      );
    }
    return Number(
      this.#db
        .prepare(
          `UPDATE jobs SET closed_at = :now
           WHERE source = :source AND board = :board AND closed_at IS NULL AND last_seen_at < :now
             AND listed_at < :cutoff`,
        )
        .run({
          now,
          source: read.source,
          board: read.board,
          cutoff: daysBefore(read.readAt, RECENT_FEED_LIFETIME_DAYS),
        }).changes,
    );
  }
}

/** Everything people type for a place: old names, states and the wider region. */
function placeWords(job: Job): string {
  const words = job.cities.flatMap((slug) => {
    const city = findCity(slug);
    return city ? [city.name, ...(city.aliases ?? []), city.state, marketName(marketOf(city))] : [];
  });
  if (job.workMode === 'remote') words.push('remote', 'work from home', 'wfh');
  if (job.workMode === 'hybrid') words.push('hybrid');
  if (job.scope === 'remote-worldwide') words.push('worldwide');
  return [...new Set(words)].join(' | ');
}
