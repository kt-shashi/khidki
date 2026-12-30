import type { Job } from '@khidki/core';
import { expect, it } from 'vitest';
import { Catalogue, LISTED_FOR_DAYS } from './catalogue.ts';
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
  return { catalogue: new Catalogue(db, NOW), store };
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
    role: 'other',
    level: null,
    minYears: null,
    maxYears: null,
    employmentType: null,
    salary,
    skills: ['Java'],
    listedAt: NOW.getTime(),
    dateIsStated: false,
    credit: null,
    verified: true,
    liveCheck: { url: expect.stringContaining('boards-api.greenhouse.io') as string },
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

it('stops showing a job when it grows old, and shows it again when it is posted afresh', () => {
  const daysAgo = (days: number) => new Date(NOW.getTime() - days * 86_400_000).toISOString();
  const jobs = [
    job('young', { postedAt: daysAgo(LISTED_FOR_DAYS - 1) }),
    job('old', { postedAt: daysAgo(LISTED_FOR_DAYS + 1) }),
  ];
  const { catalogue, store } = open(...jobs);
  expect(catalogue.jobs().map(({ id }) => id)).toEqual(['young']);
  expect(catalogue.totals().openJobs).toBe(1);

  store.saveBoard({
    source: 'greenhouse',
    board: 'acme',
    coverage: 'complete',
    feedSize: 1,
    jobs: [job('old', { postedAt: daysAgo(0) })],
    readAt: NOW,
  });
  expect(catalogue.jobs().map(({ id }) => id)).toContain('old');
});

it('says how each source is doing', () => {
  const { catalogue, store } = open(job('a'));
  store.recordFailure('lever', 'globex', 'HTTP 503', NOW);
  expect(catalogue.sources()).toEqual([
    { source: 'greenhouse', openJobs: 1, boards: 1, failingBoards: 0, lastSuccessAt: NOW.toISOString() },
    { source: 'lever', openJobs: 0, boards: 1, failingBoards: 1, lastSuccessAt: null },
  ]);
});
