import type { Job } from '@khidki/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { openDatabase, type Database } from './connection.ts';
import { Directory } from './directory.ts';
import { JobSearch, toTextQuery } from './job-search.ts';
import { JobStore, type BoardRead } from './job-store.ts';

const NOW = new Date('2026-12-30T06:00:00.000Z');
const later = (days: number) => new Date(NOW.getTime() + days * 86_400_000);

let nextId = 0;
const job = (overrides: Partial<Job> = {}): Job => {
  const id = overrides.id ?? `job${++nextId}`;
  return {
    id,
    source: 'greenhouse',
    board: 'acme',
    externalId: id,
    title: 'Software Engineer',
    company: 'Acme',
    url: `https://jobs.example/${id}`,
    applyUrl: `https://jobs.example/${id}/apply`,
    scope: 'india',
    workMode: 'onsite',
    cities: ['bengaluru'],
    category: 'engineering',
    level: 'mid',
    minYears: 3,
    maxYears: 5,
    employmentType: 'full-time',
    salary: null,
    skills: ['Java'],
    highlights: { summary: null, duties: [], requirements: [] },
    postedAt: '2026-12-29T06:00:00.000Z',
    expiresAt: null,
    fingerprint: id,
    ...overrides,
  };
};
const read = (jobs: Job[], overrides: Partial<BoardRead> = {}): BoardRead => ({
  source: 'greenhouse',
  board: 'acme',
  coverage: 'complete',
  feedSize: jobs.length,
  jobs,
  readAt: NOW,
  ...overrides,
});
const FIRST_PAGE = { number: 1, size: 20 };

let db: Database;
let store: JobStore;
let search: JobSearch;
const titles = (filters = {}) => search.search(filters, FIRST_PAGE, NOW).jobs.map(({ title }) => title);

beforeEach(() => {
  db = openDatabase(':memory:');
  store = new JobStore(db);
  search = new JobSearch(db);
});

describe('saving a board', () => {
  it('adds, updates and closes jobs as the board changes', () => {
    const [kept, dropped] = [job({ title: 'Kept' }), job({ title: 'Dropped' })];
    expect(store.saveBoard(read([kept, dropped]))).toEqual({ added: 2, updated: 0, closed: 0 });

    const next = store.saveBoard(
      read([{ ...kept, title: 'Renamed' }, job({ title: 'New' })], { readAt: later(1) }),
    );
    expect(next).toEqual({ added: 1, updated: 1, closed: 1 });
    expect(titles().sort()).toEqual(['New', 'Renamed']);
    expect(search.find(dropped.id)?.closedAt).toBe(later(1).toISOString());
  });

  it('reopens a job that comes back', () => {
    const returning = job();
    store.saveBoard(read([returning, job()]));
    store.saveBoard(read([job()], { readAt: later(1) }));
    store.saveBoard(read([returning], { readAt: later(2) }));
    expect(search.find(returning.id)?.closedAt).toBeNull();
  });

  it('believes an empty feed only when it is empty twice', () => {
    store.saveBoard(read([job()]));
    expect(store.saveBoard(read([], { readAt: later(1) })).closed).toBe(0);
    expect(store.saveBoard(read([], { readAt: later(2) })).closed).toBe(1);
  });

  it('closes at once when the feed still has jobs, only none for India', () => {
    store.saveBoard(read([job()]));
    expect(store.saveBoard(read([], { feedSize: 12, readAt: later(1) })).closed).toBe(1);
  });

  it('keeps jobs open when a board cannot be read', () => {
    store.saveBoard(read([job()]));
    store.recordFailure('greenhouse', 'acme', 'HTTP 503', later(1));
    expect(titles()).toHaveLength(1);
    expect(new Directory(db).sources()).toMatchObject([{ source: 'greenhouse', failingBoards: 1 }]);
  });

  it('closes a job on the day its source said it would end', () => {
    store.saveBoard(read([job({ expiresAt: later(5).toISOString() }), job()]));
    expect(store.closeExpired(later(4))).toBe(0);
    expect(store.closeExpired(later(5))).toBe(1);
    expect(titles()).toHaveLength(1);
  });

  it('does not take scrolling off a "recent" feed for closing, until the job is old', () => {
    const recent = { source: 'feed', board: 'all', coverage: 'recent' as const };
    const old = job({ ...recent, source: 'feed', board: 'all' });
    store.saveBoard(read([old], recent));
    expect(store.saveBoard(read([], { ...recent, feedSize: 5, readAt: later(3) })).closed).toBe(0);
    expect(store.saveBoard(read([], { ...recent, feedSize: 5, readAt: later(31) })).closed).toBe(1);
  });
});

describe('duplicates', () => {
  it("lists the employer's own posting and hides the copy on a job board", () => {
    const copy = { source: 'jobicy', board: 'all', fingerprint: 'same', title: 'Copy' };
    store.saveBoard(read([job(copy)], { source: 'jobicy', board: 'all' }));
    store.saveBoard(read([job({ fingerprint: 'same', title: 'Original' })]));
    store.markDuplicates();
    expect(titles()).toEqual(['Original']);

    store.saveBoard(read([], { feedSize: 3, readAt: later(1) }));
    store.markDuplicates();
    expect(titles()).toEqual(['Copy']);
  });

  it('keeps separate openings that one employer lists under the same title', () => {
    store.saveBoard(read([job({ fingerprint: 'same' }), job({ fingerprint: 'same' })]));
    store.markDuplicates();
    expect(titles()).toHaveLength(2);
  });
});

describe('search', () => {
  beforeEach(() => {
    store.saveBoard(
      read([
        job({ title: 'Backend Software Engineer', skills: ['JavaScript', 'Kafka'] }),
        job({
          title: 'Data Analyst',
          category: 'data',
          cities: ['gurugram'],
          level: 'fresher',
          skills: ['SQL'],
        }),
        job({ title: 'C++ Developer', cities: ['noida', 'gurugram'], skills: ['C++'] }),
        job({
          title: 'Account Executive',
          skills: ['CRM'],
          category: 'sales',
          scope: 'remote-india',
          workMode: 'remote',
          cities: [],
          postedAt: '2026-11-01T00:00:00.000Z',
        }),
      ]),
    );
  });

  it.each([
    ['sde', ['Backend Software Engineer']],
    ['software engineer bangalore', ['Backend Software Engineer']],
    ['kafka', ['Backend Software Engineer']],
    ['analysts', ['Data Analyst']],
    ['java', []],
    ['c++', ['C++ Developer']],
    ['wfh', ['Account Executive']],
    ['jobs in haryana', ['Data Analyst', 'C++ Developer']],
    ['plumber', []],
  ])('finds "%s"', (query, expected) => {
    expect(titles({ query }).sort()).toEqual([...expected].sort());
  });

  it('survives input that looks like query syntax', () => {
    for (const query of ['"', 'a AND', '* OR (', 'title:x', "'; DROP TABLE jobs; --", 'NEAR(']) {
      expect(() => titles({ query })).not.toThrow();
    }
  });

  it('filters by region, mode, level, field and age', () => {
    expect(titles({ market: 'delhi-ncr' })).toHaveLength(2);
    expect(titles({ workMode: 'remote' })).toEqual(['Account Executive']);
    expect(titles({ level: 'fresher' })).toEqual(['Data Analyst']);
    expect(titles({ category: 'sales' })).toEqual(['Account Executive']);
    expect(titles({ postedWithinDays: 7 })).toHaveLength(3);
    expect(titles({ company: 'acme', market: 'nowhere' })).toEqual([]);
  });

  it('counts a job once per region, even when it names two cities there', () => {
    expect(search.countByMarket({}, NOW)).toEqual([
      { market: 'delhi-ncr', jobs: 2 },
      { market: 'bengaluru', jobs: 1 },
    ]);
  });

  it('pages through results without repeating or losing any', () => {
    const pages = [1, 2, 3].map((number) => search.search({}, { number, size: 2 }, NOW));
    expect(pages.map(({ jobs }) => jobs.length)).toEqual([2, 2, 0]);
    expect(new Set(pages.flatMap(({ jobs }) => jobs.map(({ id }) => id))).size).toBe(4);
    expect(pages[0]?.total).toBe(4);
  });
});

it('lets every employer show a job before one employer shows a second', () => {
  const at = (minute: number) => `2026-12-29T06:0${minute}:00.000Z`;
  store.saveBoard(
    read([
      job({ title: 'Big 1', company: 'Big', postedAt: at(5) }),
      job({ title: 'Big 2', company: 'Big', postedAt: at(4) }),
      job({ title: 'Big 3', company: 'Big', postedAt: at(3) }),
      job({ title: 'Small 1', company: 'Small', postedAt: at(1) }),
      job({ title: 'Older', company: 'Old', postedAt: '2026-12-28T06:00:00.000Z' }),
    ]),
  );
  store.shareTheDay();
  expect(titles()).toEqual(['Big 1', 'Small 1', 'Big 2', 'Big 3', 'Older']);
});

it('stays quick when a search combines words and a place', () => {
  const cities = ['bengaluru', 'pune', 'noida', 'chennai'];
  store.saveBoard(
    read(
      Array.from({ length: 4_000 }, (_, i) =>
        job({ title: `Engineer ${i}`, cities: [cities[i % 4] as string] }),
      ),
    ),
  );
  const started = performance.now();
  expect(search.search({ query: 'engineer', market: 'pune' }, FIRST_PAGE, NOW).total).toBe(1_000);
  // Takes about 20 ms. Matching the text once per row instead took several seconds.
  expect(performance.now() - started).toBeLessThan(500);
});

it('ignores filler words when they are all that was typed', () => {
  expect(toTextQuery('jobs in india')).toBeNull();
});

describe('removal requests', () => {
  it('erases a company from listings and from search', () => {
    store.saveBoard(read([job({ company: 'Acme Pvt. Ltd.' })]));
    expect(store.removeCompany('ACME')).toBe(1);
    expect(titles()).toEqual([]);
    expect(titles({ query: 'software' })).toEqual([]);
  });

  it('erases one posting by its address', () => {
    const target = job();
    store.saveBoard(read([target, job()]));
    expect(store.removeUrl(target.url)).toBe(1);
    expect(titles()).toHaveLength(1);
  });

  it('purges jobs a month after they close, with the employers left empty', () => {
    store.saveBoard(read([job()]));
    store.saveBoard(read([], { feedSize: 1, readAt: later(1) }));
    expect(store.purge(later(20))).toBe(0);
    expect(store.purge(later(40))).toBe(1);
    expect(new Directory(db).company('acme')).toBeNull();
  });
});

it("offers search engines the employers' own postings, and no job board's", () => {
  store.saveBoard(read([job({ title: 'Direct' })]));
  store.saveBoard(read([job({ title: 'Shared', source: 'himalayas' })], { source: 'himalayas' }));
  expect(new Directory(db).indexableJobs().map(({ title }) => title)).toEqual(['Direct']);
});

it('reports totals for the site', () => {
  store.saveBoard(read([job(), job({ company: 'Globex', postedAt: null })]));
  const directory = new Directory(db);
  expect(directory.stats(NOW)).toEqual({
    openJobs: 2,
    companies: 2,
    addedInLastDay: 2,
    lastCheckedAt: NOW.toISOString(),
  });
  expect(directory.companies().map(({ slug }) => slug)).toEqual(['acme', 'globex']);
});
