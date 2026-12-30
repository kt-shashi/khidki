import { expect, it } from 'vitest';
import { LIVE_CHECK_ORIGINS, liveCheckFor } from './live-check.ts';

it('knows where to ask whether a job is still open', () => {
  const job = { board: 'acme inc', externalId: '42' };
  expect(liveCheckFor({ source: 'greenhouse', ...job })).toEqual({
    url: 'https://boards-api.greenhouse.io/v1/boards/acme%20inc/jobs/42',
  });
  expect(liveCheckFor({ source: 'ashby', ...job })?.find).toBe('42');
  expect(liveCheckFor({ source: 'himalayas', ...job })).toBeNull();
  expect(LIVE_CHECK_ORIGINS).toContain('https://api.lever.co');
});
