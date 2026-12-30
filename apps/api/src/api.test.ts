import type { AddressInfo } from 'node:net';
import type { JobCard } from '@khidki/core';
import { packJobs } from '@khidki/search';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { serve } from './http.ts';
import { readJobPage } from './job-page.ts';
import { Jobs, type Found, type JobDetails } from './jobs.ts';
import { mcpServer } from './mcp.ts';

const SITE = 'https://khidki.test/khidki';
const job = (id: string, more: Partial<JobCard> = {}): JobCard => ({
  id: id.repeat(12),
  title: 'Backend Engineer',
  company: { name: 'Acme', slug: 'acme' },
  scope: 'india',
  workMode: 'onsite',
  cities: ['pune'],
  role: 'backend',
  level: 'mid',
  minYears: 2,
  maxYears: 4,
  employmentType: 'full-time',
  salary: null,
  skills: ['Java'],
  listedAt: Date.parse('2026-12-30T06:00:00.000Z'),
  dateIsStated: true,
  credit: null,
  verified: true,
  ...more,
});
const LISTED = [
  job('a'),
  job('b', { title: 'Design Engineer', role: 'mechanical', cities: [] }),
  job('c', { verified: false, credit: 'adzuna' }),
];
const CHECK = 'https://boards-api.greenhouse.io/v1/boards/acme/jobs/1';
const page = (check = CHECK) =>
  `<apply-panel data-check="${check}"><a data-apply href="https://acme.test/apply?a=1&amp;b=2">Apply</a></apply-panel>`;

/** The public site and a hiring system, pretended. */
let internet: Record<string, () => Response>;
let asked: string[];
let jobs: Jobs;
beforeEach(() => {
  asked = [];
  internet = {
    [`${SITE}/search-index.json`]: () => Response.json(packJobs(LISTED, '2026-12-30T07:00:00.000Z')),
    [`${SITE}/jobs/backend-engineer-acme-${'a'.repeat(12)}/`]: () => new Response(page()),
    [CHECK]: () => Response.json({ id: 1 }),
  };
  jobs = new Jobs(`${SITE}/`, (input) => {
    const url = input instanceof Request ? input.url : input.toString();
    asked.push(url);
    return Promise.resolve(internet[url]?.() ?? new Response('', { status: 404 }));
  });
});

describe('over HTTP', () => {
  let server: ReturnType<typeof serve>;
  let base: string;
  beforeEach(async () => {
    server = serve(jobs);
    await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterEach(() => server.close());
  const get = async (path: string, options?: RequestInit) => {
    const response = await fetch(base + path, options);
    return { status: response.status, body: (await response.json()) as Record<string, unknown> };
  };

  it('finds jobs, and only those an employer vouches for', async () => {
    const { body } = await get('/jobs?role=backend&place=pune');
    expect(body).toMatchObject({ total: 1, page: 1, pages: 1, readAt: '2026-12-30T07:00:00.000Z' });
    expect((body as unknown as Found).jobs[0]).toMatchObject({
      title: 'Backend Engineer',
      company: 'Acme',
      roleName: 'Backend',
      places: ['Pune'],
      page: `${SITE}/jobs/backend-engineer-acme-${'a'.repeat(12)}/`,
    });
    expect((await get('/jobs')).body).toMatchObject({ total: 2 });
    // Several questions, one download.
    expect(asked).toEqual([`${SITE}/search-index.json`]);
  });

  it.each([
    ['/jobs?role=wizard', 'Unknown role "wizard"'],
    ['/jobs?roles=backend', 'Unknown parameter "roles"'],
    ['/jobs?all=1', 'Unknown parameter "all"'],
    ['/jobs?place=atlantis', 'Unknown place "atlantis"'],
    ['/jobs?limit=5000', '"limit" must be'],
    ['/jobs?page=0', '"page" must be'],
  ])('explains what is wrong with %s', async (path, message) => {
    const { status, body } = await get(path);
    expect(status).toBe(400);
    expect(body['error']).toContain(message);
  });

  it('gives the link to apply after checking that the job is open', async () => {
    const id = 'a'.repeat(12);
    expect((await get(`/jobs/${id}`)).body).toMatchObject({
      open: 'open',
      applyUrl: 'https://acme.test/apply?a=1&b=2',
    });
    internet[CHECK] = () => new Response('', { status: 404 });
    expect((await get(`/jobs/${id}`)).body).toMatchObject({ open: 'closed', applyUrl: null });
    internet[CHECK] = () => new Response('', { status: 503 });
    expect((await get(`/jobs/${id}`)).body).toMatchObject({
      open: 'unknown',
      applyUrl: 'https://acme.test/apply?a=1&b=2',
    });
  });

  it('knows nothing of jobs it may not pass on, or of other paths', async () => {
    expect((await get(`/jobs/${'c'.repeat(12)}`)).status).toBe(404);
    expect((await get('/jobs/../../etc')).status).toBe(404);
    expect((await get('/roles')).body).toHaveProperty('software.roles.backend');
  });

  it('says so when the site cannot be reached', async () => {
    internet = {};
    const { status, body } = await get('/jobs');
    expect(status).toBe(502);
    expect(body['error']).toContain('HTTP 404');
  });

  it('only answers questions', async () => {
    expect((await get('/jobs', { method: 'POST' })).status).toBe(405);
  });
});

it('asks nobody but the known hiring systems whether a job is open', async () => {
  internet[`${SITE}/jobs/backend-engineer-acme-${'a'.repeat(12)}/`] = () =>
    new Response(page('https://elsewhere.test/'));
  expect(await jobs.get('a'.repeat(12))).toMatchObject({ open: 'unknown' });
  expect(asked).not.toContain('https://elsewhere.test/');
});

it('takes no odd link for a link to apply', () => {
  expect(readJobPage('<a data-apply href="javascript:alert(1)">Apply</a>')).toBeNull();
  expect(readJobPage('<a href="https://acme.test/">Other</a>')).toBeNull();
});

it('answers AI agents over MCP', async () => {
  const [near, far] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'test', version: '1' });
  await Promise.all([mcpServer(jobs).connect(near), client.connect(far)]);
  expect(client.getInstructions()).toContain('apply only after they agree');
  expect((await client.listTools()).tools.map(({ name }) => name)).toEqual([
    'search_jobs',
    'get_job',
    'list_roles',
    'list_places',
  ]);
  const read = async (name: string, args: Record<string, unknown>) => {
    const { content } = await client.callTool({ name, arguments: args });
    return JSON.parse((content as { text: string }[])[0]?.text ?? '') as unknown;
  };
  const found = (await read('search_jobs', { roles: ['backend'], without: 'design' })) as Found;
  expect(found.jobs.map(({ title }) => title)).toEqual(['Backend Engineer']);
  const details = (await read('get_job', { id: found.jobs[0]?.id })) as JobDetails;
  expect(details.applyUrl).toContain('acme.test');
  expect(await client.callTool({ name: 'search_jobs', arguments: { place: 'atlantis' } })).toMatchObject({
    isError: true,
  });
  await client.close();
});
