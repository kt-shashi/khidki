import { findCity, marketOf, type JobCard, type Level, type Role, type WorkMode } from '@khidki/core/browser';
import { TextIndex } from './text-index.ts';

export interface JobFilters {
  /** Allow the final word to be incomplete in interactive searches. */
  partial?: boolean;
  query?: string | undefined;
  /** A city or a metro region, such as "pune" or "delhi-ncr". */
  market?: string | undefined;
  workMode?: WorkMode | undefined;
  level?: Level | undefined;
  /** Any of these kinds of work. */
  roles?: readonly Role[] | undefined;
  /** Words that a title must not have, separated by commas. */
  without?: string | undefined;
  /** An employer's slug. */
  company?: string | undefined;
  postedWithinDays?: number | undefined;
  /** Also jobs that no employer's own page vouches for, which may have closed. */
  unverified?: boolean | undefined;
}

export interface JobPage {
  jobs: JobCard[];
  total: number;
  /** The part of `total` that may be published. Some job boards do not allow their jobs to be counted. */
  counted: number;
}

const DAY = 86_400_000;

/**
 * After this many days a match counts half as much: a perfect one from last
 * month should not hide a good one from today.
 */
const FADES_IN_DAYS = 21;

/** One fact of every job, as a number, because numbers are far quicker to compare than text. */
class Column {
  readonly #numbers = new Map<string | null, number>();
  readonly values: number[];

  constructor(values: (string | null)[]) {
    this.values = values.map((value) => {
      let number = this.#numbers.get(value);
      if (number === undefined) {
        number = this.#numbers.size;
        this.#numbers.set(value, number);
      }
      return number;
    });
  }

  /** A test for one value, which lets every job through when no value is asked for. */
  is(value: string | undefined): (row: number) => boolean {
    if (value === undefined) return () => true;
    const number = this.#numbers.get(value);
    return (row) => this.values[row] === number;
  }

  /** A test for any of several values, which lets every job through when none is asked for. */
  isAny(values: readonly string[] | undefined): (row: number) => boolean {
    if (!values?.length) return () => true;
    const numbers = new Set(values.map((value) => this.#numbers.get(value)));
    return (row) => numbers.has(this.values[row]);
  }
}

/**
 * All jobs, held in memory and searched there. The site is a set of plain
 * files, so this runs in the visitor's browser, and once more while the site is
 * built, to pick similar jobs.
 */
export class JobIndex {
  /** In the order lists show them when nothing is searched for. */
  readonly jobs: readonly JobCard[];
  #rows: Map<string, number> | undefined;
  readonly #rowsByRole = new Map<Role, number[]>();
  readonly #markets: string[][];
  readonly #workMode: Column;
  readonly #level: Column;
  readonly #role: Column;
  readonly #company: Column;
  #text: TextIndex | undefined;

  constructor(jobs: readonly JobCard[]) {
    this.jobs = jobs;
    this.#markets = jobs.map(({ cities }) => marketsOf(cities));
    this.#workMode = new Column(jobs.map(({ workMode }) => workMode));
    this.#level = new Column(jobs.map(({ level }) => level));
    this.#role = new Column(jobs.map(({ role }) => role));
    this.#company = new Column(jobs.map(({ company }) => company.slug));
  }

  find(id: string): JobCard | null {
    return this.jobs[this.#rowOf(id) ?? -1] ?? null;
  }

  /** How many more jobs a search would find if it took in unverified ones. */
  countUnverified(filters: JobFilters, now = new Date()): number {
    const { rows } = this.#select({ ...filters, unverified: true }, now);
    return this.#counted(rows.filter((row) => !this.jobs[row]?.verified));
  }

  /** Best match first when there are words to match, and newest first when there are none. */
  search(filters: JobFilters, page: { number: number; size: number }, now = new Date()): JobPage {
    const { rows, scores } = this.#select(filters, now);
    if (scores) {
      const rank = new Map(rows.map((row) => [row, this.#fade(scores.get(row) ?? 0, row, now)]));
      rows.sort((a, b) => (rank.get(b) ?? 0) - (rank.get(a) ?? 0) || this.#newestFirst(a, b));
    }
    const start = (Math.max(1, page.number) - 1) * page.size;
    return {
      jobs: this.#cards(rows.slice(start, start + page.size)),
      total: rows.length,
      counted: this.#counted(rows),
    };
  }

  /**
   * How many jobs each market has under the other filters, largest first. Jobs that may not be
   * counted put their market on the list, without adding to its number.
   */
  countByMarket(filters: JobFilters, now = new Date()): { market: string; jobs: number }[] {
    const counts = new Map<string, number>();
    for (const row of this.#select({ ...filters, market: undefined }, now).rows) {
      const one = this.jobs[row]?.credit ? 0 : 1;
      for (const market of this.#markets[row] ?? []) counts.set(market, (counts.get(market) ?? 0) + one);
    }
    return [...counts]
      .map(([market, jobs]) => ({ market, jobs }))
      .sort((a, b) => b.jobs - a.jobs || a.market.localeCompare(b.market));
  }

  /** How many jobs there are of each role under the other filters. Jobs that may not be counted are left out. */
  countByRole(filters: JobFilters, now = new Date()): ReadonlyMap<Role, number> {
    const counts = new Map<Role, number>();
    for (const row of this.#select({ ...filters, roles: undefined }, now).rows) {
      const job = this.jobs[row];
      if (job && !job.credit) counts.set(job.role, (counts.get(job.role) ?? 0) + 1);
    }
    return counts;
  }

  /** Jobs like this one at other employers. A title in the same words says most, then seniority and place. */
  similarTo(id: string, limit: number): JobCard[] {
    const here = this.#rowOf(id);
    const job = this.find(id);
    if (here === undefined || !job) return [];
    const alike = this.#words.titlesLike(here);
    const sameEmployer = this.#company.is(job.company.slug);
    const sameLevel = this.#level.values[here];
    const sameMode = this.#workMode.values[here];
    const nearby = new Set(this.#markets[here]);

    return this.#closest(this.#inRole(job.role), limit, (row) => {
      if (sameEmployer(row) || !this.jobs[row]?.verified) return 0;
      return (
        1 +
        8 * (alike[row] ?? 0) +
        (this.#level.values[row] === sameLevel ? 2 : 0) +
        (this.#workMode.values[row] === sameMode ? 1 : 0) +
        (nearby.size > 0 && this.#markets[row]?.some((market) => nearby.has(market)) ? 2 : 0)
      );
    });
  }

  /** Jobs that share the most words with a text, such as the address of a job that has closed. */
  nearestTo(text: string, limit: number): JobCard[] {
    const words = text.split(/[^\p{L}\p{N}+#]+/u).filter((word) => word.length > 1);
    const found = words.map((word) => this.#words.match(word) ?? new Map<number, number>());
    const enough = Math.min(2, words.length);
    const rows = new Set(found.flatMap((scores) => [...scores.keys()]));
    return this.#closest(rows, limit, (row) => {
      const matched = found.filter((scores) => scores.has(row));
      if (matched.length < enough) return 0;
      return matched.reduce((sum, scores) => sum + (scores.get(row) ?? 0), 0);
    });
  }

  /** Reading every word takes a moment, so it waits until someone searches. */
  get #words(): TextIndex {
    return (this.#text ??= new TextIndex(this.jobs));
  }

  #select(filters: JobFilters, now: Date): { rows: number[]; scores: Map<number, number> | null } {
    const { query, market, postedWithinDays } = filters;
    const scores = query ? this.#words.match(query, filters.partial) : null;
    const since = postedWithinDays ? now.getTime() - postedWithinDays * DAY : -Infinity;
    const tests = [
      (row: number) => filters.unverified === true || this.jobs[row]?.verified === true,
      this.#workMode.is(filters.workMode),
      this.#level.is(filters.level),
      this.#role.isAny(filters.roles),
      this.#titleWithout(filters.without),
      this.#company.is(filters.company),
      (row: number) => !market || (this.#markets[row]?.includes(market) ?? false),
      (row: number) => this.#listedAt(row) >= since,
    ];
    const rows = scores ? [...scores.keys()].sort((a, b) => a - b) : [...this.jobs.keys()];
    return { rows: rows.filter((row) => tests.every((fits) => fits(row))), scores };
  }

  #titleWithout(words: string | undefined): (row: number) => boolean {
    const unwanted = (words ?? '')
      .split(',')
      .map((word) => word.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .filter(Boolean);
    if (unwanted.length === 0) return () => true;
    // From the start of a word on, so that "design" also leaves out "designer".
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(?:${unwanted.join('|')})`, 'iu');
    return (row) => !pattern.test(this.jobs[row]?.title ?? '');
  }

  #counted(rows: number[]): number {
    return rows.reduce((sum, row) => sum + (this.jobs[row]?.credit ? 0 : 1), 0);
  }

  #fade(score: number, row: number, now: Date): number {
    const days = Math.max(0, now.getTime() - this.#listedAt(row)) / DAY;
    return score / (1 + days / FADES_IN_DAYS);
  }

  /** The best few of some jobs. A likeness of 0 leaves a job out. */
  #closest(rows: Iterable<number>, limit: number, likeness: (row: number) => number): JobCard[] {
    const best: { row: number; score: number }[] = [];
    let least = 0;
    for (const row of rows) {
      const score = likeness(row);
      if (score <= 0 || score < least) continue;
      best.push({ row, score });
      best.sort((a, b) => b.score - a.score || this.#newestFirst(a.row, b.row));
      if (best.length > limit) best.pop();
      if (best.length === limit) least = best.at(-1)?.score ?? 0;
    }
    return this.#cards(best.map(({ row }) => row));
  }

  #rowOf(id: string): number | undefined {
    this.#rows ??= new Map(this.jobs.map((job, row) => [job.id, row]));
    return this.#rows.get(id);
  }

  #inRole(role: Role): number[] {
    let rows = this.#rowsByRole.get(role);
    if (!rows) {
      const fits = this.#role.is(role);
      rows = [...this.jobs.keys()].filter(fits);
      this.#rowsByRole.set(role, rows);
    }
    return rows;
  }

  #listedAt(row: number): number {
    return this.jobs[row]?.listedAt ?? 0;
  }

  #newestFirst(a: number, b: number): number {
    return this.#listedAt(b) - this.#listedAt(a) || a - b;
  }

  #cards(rows: number[]): JobCard[] {
    return rows.map((row) => this.jobs[row]).filter((job) => job !== undefined);
  }
}

const marketOfCity = new Map<string, string>();

/** The markets some cities belong to. Most jobs name one city, and few cities are ever named. */
function marketsOf(cities: readonly string[]): string[] {
  const markets = cities.map((slug) => {
    let market = marketOfCity.get(slug);
    if (market === undefined) {
      const city = findCity(slug);
      market = city ? marketOf(city) : slug;
      marketOfCity.set(slug, market);
    }
    return market;
  });
  return markets.length > 1 ? [...new Set(markets)] : markets;
}
