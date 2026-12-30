import type { JobCard } from '@khidki/core/browser';
import { expect, it } from 'vitest';
import { packJobs, unpackJobs } from './search-file.ts';

const jobs: JobCard[] = [
  {
    id: '3f9a1c2b7d4e',
    title: 'Data Analyst',
    company: { name: 'Acme', slug: 'acme' },
    scope: 'india',
    workMode: 'hybrid',
    cities: ['noida', 'pune'],
    role: 'data-analyst',
    level: 'senior',
    minYears: 0,
    maxYears: 7,
    employmentType: 'contract',
    salary: { min: 1_200_000, max: null, currency: 'INR', period: 'year' },
    skills: ['SQL', 'Python'],
    listedAt: Date.parse('2026-12-30T06:00:00.000Z'),
    dateIsStated: true,
    credit: null,
    verified: true,
  },
  {
    id: '000000000abc',
    title: 'Writer “Hindi”',
    company: { name: 'Globex', slug: 'globex' },
    scope: 'remote-worldwide',
    workMode: 'remote',
    cities: [],
    role: 'other',
    level: null,
    minYears: null,
    maxYears: null,
    employmentType: null,
    salary: null,
    skills: [],
    listedAt: Date.parse('2025-06-01T06:30:00.000Z'),
    dateIsStated: false,
    credit: 'adzuna',
    verified: false,
  },
];

it('gives back every job as it went in', () => {
  const file = packJobs(jobs, '2026-12-30T06:10:00.000Z');
  // What a visitor downloads is text, so the test sends it through text as well.
  expect(unpackJobs(JSON.parse(JSON.stringify(file)) as typeof file)).toEqual(jobs);
});

it('works before there are any jobs', () => {
  expect(unpackJobs(packJobs([], null))).toEqual([]);
});

it('refuses a layout it does not know', () => {
  expect(() => unpackJobs({ ...packJobs(jobs, null), version: 99 })).toThrow('layout 99');
});
