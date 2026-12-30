import { Catalogue, JobStore, openDatabase } from '@khidki/db';
import { expect, it } from 'vitest';
import { addSampleJobs } from './sample.ts';

it('covers every kind of page: all modes, a long employer, pay and extracts', () => {
  const db = openDatabase(':memory:');
  const added = addSampleJobs(new JobStore(db));
  const jobs = new Catalogue(db).jobs();
  expect(added).toHaveLength(90);
  expect(jobs).toHaveLength(90);
  expect(new Set(jobs.map(({ workMode }) => workMode))).toEqual(new Set(['onsite', 'hybrid', 'remote']));
  expect(new Set(jobs.map(({ category }) => category)).size).toBeGreaterThan(3);
  expect(jobs.filter(({ company }) => company.name === 'Example Large Employer').length).toBeGreaterThan(50);
  expect(jobs.some(({ salary }) => salary)).toBe(true);
  expect(jobs.every(({ highlights }) => highlights.duties.length > 0)).toBe(true);
});
