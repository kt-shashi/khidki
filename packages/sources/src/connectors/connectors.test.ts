import { SOURCES, normalizeJob, type Job, type RawJob } from '@khidki/core';
import { describe, expect, it } from 'vitest';
import type { Board } from '../connector.ts';
import { HttpClient } from '../http/client.ts';
import { CONNECTORS } from './index.ts';
import { nameFromPage, nameFromSlug, toIso, toWorkMode } from './parsing.ts';

/** Answers each address with the given body, in the shape the real source uses. */
function pretendInternet(pages: Record<string, unknown>) {
  const requested: string[] = [];
  const http = new HttpClient({
    userAgent: 'job-indexer/0.1',
    minIntervalMs: 0,
    sleep: () => Promise.resolve(),
    fetch: (input) => {
      const url = input instanceof Request ? input.url : input.toString();
      if (!url.endsWith('/robots.txt')) requested.push(url);
      const body = pages[url];
      const text = typeof body === 'string' ? body : JSON.stringify(body ?? {});
      return Promise.resolve(new Response(text, { status: body ? 200 : 404 }));
    },
  });
  return { http, requested };
}

async function readOne(board: Board, pages: Record<string, unknown>): Promise<RawJob> {
  const { http } = pretendInternet(pages);
  const { jobs } = await CONNECTORS[board.source].read(board, http);
  expect(jobs).toHaveLength(1);
  return jobs[0] as RawJob;
}

function listed(raw: RawJob, source: string): Job {
  const result = normalizeJob(raw, { source, board: 'acme' });
  if (!result.ok) throw new Error(`${result.reason}: ${result.detail ?? ''}`);
  return result.job;
}

it('has a connector for every source in the catalogue', () => {
  expect(Object.keys(CONNECTORS).sort()).toEqual(SOURCES.map(({ id }) => id).sort());
  for (const [id, connector] of Object.entries(CONNECTORS)) expect(connector.source).toBe(id);
});

describe('greenhouse', () => {
  const api = 'https://boards-api.greenhouse.io/v1/boards/acme/jobs';
  const posting = {
    id: 101,
    title: 'Backend Engineer',
    company_name: 'Acme',
    absolute_url: 'https://job-boards.greenhouse.io/acme/jobs/101',
    location: { name: 'Bengaluru, India' },
    offices: [{ name: 'India', location: 'India' }],
    departments: [{ name: 'Engineering' }],
    metadata: [
      { name: 'Workplace Type', value: 'Hybrid' },
      { name: 'Level', value: ['a'] },
    ],
    first_published: '2026-12-20T03:49:28-05:00',
    content:
      '&lt;h3&gt;Requirements&lt;/h3&gt;&lt;ul&gt;&lt;li&gt;4+ years of experience in R&amp;amp;D&lt;/li&gt;&lt;/ul&gt;',
  };

  it('unescapes the description and reads custom fields', async () => {
    const raw = await readOne(
      { source: 'greenhouse', board: 'acme' },
      { [`${api}?content=true`]: { jobs: [posting] } },
    );
    expect(listed(raw, 'greenhouse')).toMatchObject({
      externalId: '101',
      company: 'Acme',
      workMode: 'hybrid',
      cities: ['bengaluru'],
      minYears: 4,
      highlights: { requirements: ['4+ years of experience in R&D'] },
      postedAt: '2026-12-20T08:49:28.000Z',
    });
  });

  it('asks the offices where a bare "Remote" job is', async () => {
    const remote = { ...posting, location: { name: 'Remote' }, metadata: null };
    const raw = await readOne(
      { source: 'greenhouse', board: 'acme' },
      { [`${api}?content=true`]: { jobs: [remote] } },
    );
    expect(raw.locations).toEqual([{ text: 'Remote' }, { text: 'India' }]);
  });

  it('skips a broken posting and keeps the rest', async () => {
    const { http, requested } = pretendInternet({ [api]: { jobs: [{ id: 'x' }, posting] } });
    const feed = await CONNECTORS.greenhouse.read({ source: 'greenhouse', board: 'acme' }, http, {
      brief: true,
    });
    expect(feed.size).toBe(2);
    expect(feed.jobs).toHaveLength(1);
    expect(requested).toEqual([api]);
  });
});

it('reads lever, whose country belongs to the main location only', async () => {
  const raw = await readOne(
    { source: 'lever', board: 'acme', company: 'Acme' },
    {
      'https://api.lever.co/v0/postings/acme?mode=json': [
        {
          id: 'a-1',
          text: 'Area Manager',
          hostedUrl: 'https://jobs.lever.co/acme/a-1',
          applyUrl: 'https://jobs.lever.co/acme/a-1/apply',
          createdAt: 1_795_675_777_902,
          country: 'IN',
          workplaceType: 'onsite',
          categories: {
            location: 'Head office',
            allLocations: ['Head office', 'Dubai'],
            commitment: 'Full Time',
          },
          description: '<div>About</div>',
          lists: [{ text: 'Responsibilities', content: '<li>Run the northern region</li>' }],
          salaryRange: { min: 1_200_000, max: 1_800_000, currency: 'inr', interval: 'per-year-salary' },
        },
      ],
    },
  );
  expect(listed(raw, 'lever')).toMatchObject({
    scope: 'india',
    workMode: 'onsite',
    employmentType: 'full-time',
    salary: { min: 1_200_000, max: 1_800_000, currency: 'INR', period: 'year' },
    highlights: { duties: ['Run the northern region'] },
    applyUrl: 'https://jobs.lever.co/acme/a-1/apply',
  });
});

it('reads ashby, and leaves out jobs the employer has not listed', async () => {
  const job = {
    id: 'b-1',
    title: 'Account Director',
    jobUrl: 'https://jobs.ashbyhq.com/acme/b-1',
    isListed: true,
    isRemote: true,
    workplaceType: 'Hybrid',
    location: 'Singapore',
    address: { postalAddress: { addressCountry: 'Singapore' } },
    secondaryLocations: [
      { location: 'Mumbai, India', address: { postalAddress: { addressCountry: 'India' } } },
    ],
    employmentType: 'FullTime',
    publishedAt: '2026-09-10T06:21:47.936+00:00',
    compensation: {
      summaryComponents: [
        {
          compensationType: 'Salary',
          interval: '1 YEAR',
          currencyCode: 'INR',
          minValue: 5_000_000,
          maxValue: 6_000_000,
        },
      ],
    },
  };
  const raw = await readOne(
    { source: 'ashby', board: 'acme' },
    {
      'https://api.ashbyhq.com/posting-api/job-board/acme?includeCompensation=true': {
        jobs: [job, { ...job, id: 'b-2', isListed: false }],
      },
    },
  );
  expect(listed(raw, 'ashby')).toMatchObject({
    workMode: 'hybrid',
    cities: ['mumbai'],
    salary: { min: 5_000_000 },
  });
});

it('reads workable, with one entry per location', async () => {
  const raw = await readOne(
    { source: 'workable', board: 'acme' },
    {
      'https://apply.workable.com/api/v1/widget/accounts/acme?details=true': {
        name: 'Acme',
        jobs: [
          {
            shortcode: 'DD1',
            title: 'Accountant',
            url: 'https://apply.workable.com/j/DD1',
            telecommuting: false,
            published_on: '2026-12-16',
            locations: [{ city: 'Hyderabad', region: 'Telangana', country: 'India', countryCode: 'IN' }],
          },
        ],
      },
    },
  );
  expect(listed(raw, 'workable')).toMatchObject({
    company: 'Acme',
    cities: ['hyderabad'],
    category: 'finance',
  });
});

it('reads the RSS feed of a kula careers page', async () => {
  const raw = await readOne(
    { source: 'kula', board: 'acme' },
    {
      'https://careers.kula.ai/acme/feed': `<?xml version="1.0"?>
        <rss xmlns:job="https://kula.ai/rss" version="2.0"><channel>
          <title>Acme Payments</title>
          <item>
            <title>Security Engineer &amp; Analyst</title>
            <link>https://careers.kula.ai/acme/4467/apply</link>
            <pubDate>Tue, 11 Aug 2026 06:02:43 +0000</pubDate>
            <category>Engineering</category>
            <description><![CDATA[<p><strong>Responsibilities:</strong></p><ul><li>Find weak points before others do</li></ul>]]></description>
            <job:referencenumber>4467-2194</job:referencenumber>
            <job:employmentType>FULL_TIME</job:employmentType>
            <job:workplace>OFFICE</job:workplace>
            <job:location><job:city>Bengaluru</job:city><job:country>India</job:country></job:location>
          </item>
          <item><title>No link</title></item>
        </channel></rss>`,
    },
  );
  expect(listed(raw, 'kula')).toMatchObject({
    externalId: '4467-2194',
    title: 'Security Engineer & Analyst',
    company: 'Acme Payments',
    cities: ['bengaluru'],
    workMode: 'onsite',
    employmentType: 'full-time',
    highlights: { duties: ['Find weak points before others do'] },
    postedAt: '2026-08-11T06:02:43.000Z',
  });
});

describe('job boards', () => {
  it('reads himalayas page by page, once per job, with its own apply link', async () => {
    const page = (number: number) =>
      `https://himalayas.app/jobs/api/search?country=IN&sort=recent&page=${number}`;
    const job = {
      guid: 'https://himalayas.app/companies/acme/jobs/writer',
      title: 'Writer',
      companyName: 'Acme',
      applicationLink: 'https://himalayas.app/companies/acme/jobs/writer',
      locationRestrictions: [],
      pubDate: 1_798_563_758,
      expiryDate: 1_803_747_757,
    };
    const { http, requested } = pretendInternet({
      [page(1)]: { jobs: [job] },
      [page(2)]: { jobs: [job] },
      [page(3)]: { jobs: [] },
    });
    const feed = await CONNECTORS.himalayas.read({ source: 'himalayas', board: 'india' }, http);
    expect(requested).toHaveLength(3);
    expect(feed.jobs).toHaveLength(1);
    expect(listed(feed.jobs[0] as RawJob, 'himalayas')).toMatchObject({
      scope: 'remote-worldwide',
      applyUrl: job.applicationLink,
      expiresAt: '2027-02-27T17:02:37.000Z',
    });
  });

  it('reads adzuna in Indian time, and drops the salaries it only predicts', async () => {
    const page =
      'https://api.adzuna.com/v1/api/jobs/in/search/1?results_per_page=50&sort_by=date&max_days_old=7';
    const job = (id: string, extra: object) => ({
      id,
      title: 'Electrical Design Engineer',
      company: { display_name: 'Acme' },
      redirect_url: `https://www.adzuna.in/details/${id}?utm_source=x`,
      location: { area: ['India', 'Karnataka', 'Bangalore'] },
      description: 'R&D work, <5 years, and more …',
      created: '2026-12-30T16:46:51Z',
      contract_time: 'full_time',
      salary_min: 1_200_000,
      salary_max: 1_500_000,
      ...extra,
    });
    const { http, requested } = pretendInternet({
      [page]: {
        results: [job('1', { salary_is_predicted: '0' }), job('2', { salary_is_predicted: '1' }), {}],
      },
    });
    const feed = await CONNECTORS.adzuna.read({ source: 'adzuna', board: 'india' }, http);
    expect(requested).toHaveLength(1);
    expect(feed.size).toBe(3);
    const [stated, predicted] = feed.jobs.map((raw) => listed(raw, 'adzuna'));
    expect(stated).toMatchObject({
      cities: ['bengaluru'],
      employmentType: 'full-time',
      salary: { min: 1_200_000, max: 1_500_000, currency: 'INR', period: 'year' },
      postedAt: '2026-12-30T11:16:51.000Z',
    });
    expect(predicted?.salary).toBeNull();
  });

  it('follows the jobicy cursor and reads its list of regions', async () => {
    const first = 'https://jobicy.com/api/jobs?count=100&geo=india%2Canywhere';
    const job = (id: number, jobGeo: string) => ({
      id,
      jobGeo,
      url: `https://jobicy.com/jobs/${id}`,
      jobTitle: 'Analyst',
      companyName: 'Acme',
      pubDate: '2026-12-29T18:36:00+00:00',
    });
    const { http } = pretendInternet({
      [first]: { jobs: [job(1, 'APAC,  EMEA')], nextCursor: 'next' },
      [`${first}&cursor=next`]: { jobs: [job(2, 'Anywhere')], nextCursor: null },
    });
    const { jobs } = await CONNECTORS.jobicy.read({ source: 'jobicy', board: 'india' }, http);
    expect(jobs.map((raw) => listed(raw, 'jobicy').scope)).toEqual(['remote-apac', 'remote-worldwide']);
  });
});

it('understands the small differences between sources', () => {
  expect(nameFromSlug('acme-ai')).toBe('Acme AI');
  expect(nameFromPage('<title>Tom &amp; Co Jobs</title>')).toBe('Tom & Co');
  expect(nameFromPage('<p>No title</p>')).toBeNull();
  expect(toIso(1_795_675_777)).toBe(toIso(1_795_675_777_000));
  expect(toIso('not a date')).toBeNull();
  expect(['On-site', 'OnSite', 'In office', 'Fully remote', 'unspecified'].map(toWorkMode)).toEqual([
    'onsite',
    'onsite',
    'onsite',
    'remote',
    null,
  ]);
});
