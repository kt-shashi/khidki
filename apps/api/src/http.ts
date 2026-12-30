import { createServer, type Server } from 'node:http';
import { ROLE_GROUPS } from '@khidki/core/browser';
import type { Jobs } from './jobs.ts';
import { MOST_JOBS, QueryError, readQuery } from './query.ts';

const HELP = {
  about: 'Khidki on your own computer. Only jobs that the employer’s own hiring system lists.',
  'GET /jobs': {
    role: 'any of GET /roles, and it can be repeated: role=backend&role=fullstack',
    field: 'a whole field, such as software',
    not: 'words a title must not have, with commas: not=senior,lead',
    q: 'words to look for',
    place: 'any of GET /places, such as bengaluru',
    level: 'intern, fresher, mid, senior or lead',
    mode: 'onsite, hybrid or remote',
    within: 'posted in the last 1, 3, 7 or 30 days',
    limit: `jobs on a page, up to ${MOST_JOBS}`,
    page: 'which page, from 1',
  },
  'GET /jobs/{id}': 'one job with its link to apply, after checking that it is still open',
  'GET /roles': 'the roles, by field',
  'GET /places': 'the places, with how many jobs each has',
};

/** Names this computer has for itself. Any other means that a website is trying to reach in through the browser. */
const LOCAL = /^(?:localhost|127\.0\.0\.1)(?::\d+)?$/;

async function answer(jobs: Jobs, url: URL): Promise<[status: number, body: unknown]> {
  if (url.pathname === '/') return [200, HELP];
  if (url.pathname === '/roles') return [200, ROLE_GROUPS];
  if (url.pathname === '/places') return [200, await jobs.places()];
  if (url.pathname === '/jobs') return [200, await jobs.search(readQuery(url.searchParams))];
  const id = /^\/jobs\/([0-9a-f]{12})$/.exec(url.pathname)?.[1];
  const job = id ? await jobs.get(id) : null;
  return job
    ? [200, job]
    : [404, { error: id ? 'This job is no longer listed.' : 'Nothing is here. See GET /.' }];
}

/** A web server for this computer only. It answers questions and changes nothing. */
export function serve(jobs: Jobs): Server {
  return createServer((request, response) => {
    const send = (status: number, body: unknown) => {
      response.writeHead(status, {
        'content-type': 'application/json; charset=utf-8',
        'x-content-type-options': 'nosniff',
      });
      response.end(`${JSON.stringify(body, null, 2)}\n`);
    };
    if (!LOCAL.test(request.headers.host ?? '')) return send(403, { error: 'Only for this computer.' });
    if (request.method !== 'GET') return send(405, { error: 'Only GET works here.' });
    answer(jobs, new URL(request.url ?? '/', 'http://localhost')).then(
      ([status, body]) => send(status, body),
      (error: unknown) =>
        send(error instanceof QueryError ? 400 : 502, {
          error: error instanceof Error ? error.message : String(error),
        }),
    );
  });
}
