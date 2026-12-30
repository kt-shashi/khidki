import { expect, it } from 'vitest';
import { askWhetherOpen } from './ask-open.ts';

const says =
  (status: number, body = '') =>
  () =>
    Promise.resolve(new Response(body, { status }));

it.each([
  ['open', 200, '{"id":42}', undefined],
  ['closed', 404, '', undefined],
  ['unknown', 500, '', undefined],
  ['unknown', 429, '', '42'],
  ['open', 200, '{"jobs":[{"id":"42"}]}', '42'],
  ['closed', 200, '{"jobs":[]}', '42'],
  ['unknown', 200, '<html>Please wait</html>', '42'],
])('takes the job to be %s when the answer is %i %s', async (expected, status, body, find) => {
  expect(await askWhetherOpen('https://api.test/', find, says(status, body))).toBe(expected);
});

it('does not take a lost connection for a closed job', async () => {
  expect(
    await askWhetherOpen('https://api.test/', undefined, () => Promise.reject(new Error('offline'))),
  ).toBe('unknown');
});
