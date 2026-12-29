import { expect, it } from 'vitest';
import { jobHref, jobIdFrom } from './job-href';

const id = '3f9a1c2b7d4e';

it('makes readable addresses that lead back to the job', () => {
  const href = jobHref({ id, title: 'Sr. Engineer (R&D)', company: { name: 'Acme' } });
  expect(href).toBe(`/jobs/sr-engineer-r-and-d-acme-${id}`);
  expect(jobIdFrom(href.replace('/jobs/', ''))).toBe(id);
});

it('works when a title has nothing to spell, and refuses other addresses', () => {
  expect(jobHref({ id, title: 'अनुवादक', company: { name: 'संस्था' } })).toBe(`/jobs/${id}`);
  expect(jobIdFrom(id)).toBe(id);
  expect(jobIdFrom('engineer-at-acme')).toBeNull();
  expect(jobIdFrom("x-' OR 1=1")).toBeNull();
});
