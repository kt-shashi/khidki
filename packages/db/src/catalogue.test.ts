import type { Job } from '@khidki/core';
import { expect, it } from 'vitest';
import { Catalogue } from './catalogue.ts';
import { openDatabase } from './connection.ts';
import { JobStore } from './job-store.ts';

const NOW = new Date('2026-12-30T06:00:00.000Z');

const job = (id: string, overrides: Partial<Job> = {}): Job => ({
  id,
  source: 'greenhouse',
  board: 'acme',
  externalId: id,
  title: `Job ${id}`,
  company: 'Acme',
  url: `https://jobs.example/${id}`,
  applyUrl: `https://jobs.example/${id}/apply`,
  scope: 'india',
  workMode: 'onsite',
  cities: ['noida', 'pune'],
  category: 'engineering',
  level: null,
  minYears: null,
  maxYears: null,
  employmentType: null,
  salary: null,
  skills: ['Java'],
  highlights: { summary: 'A job.', duties: [], requirements: ['Java'] },
  postedAt: '2026-12-29T06:00:00.000Z',
  expiresAt: null,
  fingerprint: id,
  ...overrides,
});

function open(...jobs: Job[]) {
  const db = openDatabase(':memory:');
  const store = new JobStore(db);
  store.saveBoard({
    source: 'greenhouse',
    board: 'acme',
    coverage: 'complete',
    feedSize: jobs.length,
    jobs,
    readAt: NOW,
  });
  store.markDuplicates();
  store.shareTheDay();
  return { catalogue: new Catalogue(db), store };
}

it('gives everything a page shows', () => {
  const salary = { min: 1_200_000, max: null, currency: 'INR', period: 'year' } as const;
  const [listed] = open(job('a', { salary, postedAt: null })).catalogue.jobs();
  expect(listed).toEqual({
    id: 'a',
    title: 'Job a',
    company: { name: 'Acme', slug: 'acme' },
    scope: 'india',
    workMode: 'onsite',
    cities: ['noida', 'pune'],
    category: 'engineering',
    level: null,
    minYears: null,
    maxYears: null,
    employmentType: null,
    salary,
    skills: ['Java'],
    listedAt: NOW.toISOString(),
    dateIsStated: false,
    source: 'greenhouse',
    url: 'https://jobs.example/a',
    applyUrl: 'https://jobs.example/a/apply',
    highlights: { summary: 'A job.', duties: [], requirements: ['Java'] },
    lastSeenAt: NOW.toISOString(),
  });
});

it('lets every employer show a job before one employer shows a second', () => {
  const at = (minute: number) => `2026-12-29T06:0${minute}:00.000Z`;
  const { catalogue } = open(
    job('big1', { company: 'Big', postedAt: at(5) }),
    job('big2', { company: 'Big', postedAt: at(4) }),
    job('big3', { company: 'Big', postedAt: at(3) }),
    job('small', { company: 'Small', postedAt: at(1) }),
    job('older', { company: 'Old', postedAt: '2026-12-28T06:00:00.000Z' }),
  );
  expect(catalogue.jobs().map(({ id }) => id)).toEqual(['big1', 'small', 'big2', 'big3', 'older']);
});

it('leaves out jobs that have closed, and counts the rest', () => {
  const { catalogue, store } = open(job('a'), job('b', { company: 'Globex' }));
  expect(catalogue.totals()).toEqual({ openJobs: 2, companies: 2 });
  store.saveBoard({
    source: 'greenhouse',
    board: 'acme',
    coverage: 'complete',
    feedSize: 1,
    jobs: [job('a')],
    readAt: new Date(NOW.getTime() + 60_000),
  });
  expect(catalogue.jobs().map(({ id }) => id)).toEqual(['a']);
  expect(catalogue.totals()).toEqual({ openJobs: 1, companies: 1 });
});

it('says how each source is doing', () => {
  const { catalogue, store } = open(job('a'));
  store.recordFailure('lever', 'globex', 'HTTP 503', NOW);
  expect(catalogue.sources()).toEqual([
    { source: 'greenhouse', openJobs: 1, boards: 1, failingBoards: 0, lastSuccessAt: NOW.toISOString() },
    { source: 'lever', openJobs: 0, boards: 1, failingBoards: 1, lastSuccessAt: null },
  ]);
});
