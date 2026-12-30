import type { Job } from '@khidki/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { Catalogue } from './catalogue.ts';
import { openDatabase, type Database } from './connection.ts';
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

let db: Database;
let store: JobStore;
const titles = () => new Catalogue(db, NOW).jobs().map(({ title }) => title);
const closedAt = (id: string) => db.prepare('SELECT closed_at FROM jobs WHERE id = ?').get(id)?.['closed_at'];

beforeEach(() => {
  db = openDatabase(':memory:');
  store = new JobStore(db);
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
    expect(closedAt(dropped.id)).toBe(later(1).toISOString());
  });

  it('reopens a job that comes back', () => {
    const returning = job();
    store.saveBoard(read([returning, job()]));
    store.saveBoard(read([job()], { readAt: later(1) }));
    store.saveBoard(read([returning], { readAt: later(2) }));
    expect(closedAt(returning.id)).toBeNull();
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
    expect(new Catalogue(db, NOW).sources()).toMatchObject([{ source: 'greenhouse', failingBoards: 1 }]);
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

    const brief = { ...recent, feedSize: 5, lifetimeDays: 7 };
    store.saveBoard(read([job({ ...recent })], brief));
    expect(store.saveBoard(read([], { ...brief, readAt: later(6) })).closed).toBe(0);
    expect(store.saveBoard(read([], { ...brief, readAt: later(9) })).closed).toBe(1);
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

describe('removal requests', () => {
  it('erases a company from listings and from search', () => {
    store.saveBoard(read([job({ company: 'Acme Pvt. Ltd.' })]));
    expect(store.removeCompany('ACME')).toBe(1);
    expect(titles()).toEqual([]);
    expect(db.prepare('SELECT count(*) AS left FROM job_cities').get()).toEqual({ left: 0 });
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
    expect(db.prepare('SELECT count(*) AS left FROM companies').get()).toEqual({ left: 0 });
  });
});
