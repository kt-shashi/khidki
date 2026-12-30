import { expect, it } from 'vitest';
import { jobPath, jobSlugIn } from './job-path.ts';

const id = '3f9a1c2b7d4e';

it('makes readable addresses that lead back to the job', () => {
  const path = jobPath({ id, title: 'Sr. Engineer (R&D)', company: { name: 'Acme' } });
  expect(path).toBe(`/jobs/sr-engineer-r-and-d-acme-${id}/`);
  expect(jobSlugIn(path)).toEqual({ slug: `sr-engineer-r-and-d-acme-${id}`, id });
});

it('works when a title has nothing to spell', () => {
  const path = jobPath({ id, title: 'अनुवादक', company: { name: 'संस्था' } });
  expect(path).toBe(`/jobs/${id}/`);
  expect(jobSlugIn(path)?.id).toBe(id);
});

it.each(['/jobs/engineer-at-acme/', "/jobs/x-' OR 1=1/", '/about/', `/jobs/${id}/more/`, '/jobs/'])(
  'finds no job in %s',
  (path) => {
    expect(jobSlugIn(path)).toBeNull();
  },
);
