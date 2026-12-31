import type { JobCard } from '@khidki/core/browser';
import { describe, expect, it } from 'vitest';
import { JobIndex, type JobFilters } from './job-index.ts';

const NOW = new Date('2026-12-30T06:00:00.000Z');
const daysAgo = (days: number) => NOW.getTime() - days * 86_400_000;

let made = 0;
const job = (overrides: Partial<JobCard> = {}): JobCard => ({
  id: (++made).toString(16).padStart(12, '0'),
  title: 'Software Engineer',
  company: { name: 'Acme', slug: 'acme' },
  scope: 'india',
  workMode: 'onsite',
  cities: ['bengaluru'],
  role: 'backend',
  level: 'mid',
  minYears: 3,
  maxYears: 5,
  employmentType: 'full-time',
  salary: null,
  skills: [],
  listedAt: daysAgo(1),
  dateIsStated: true,
  credit: null,
  verified: true,
  ...overrides,
});
const at = (name: string) => ({ name, slug: name.toLowerCase().replaceAll(' ', '-') });
const titles = (jobs: JobCard[]) => jobs.map(({ title }) => title);

const index = new JobIndex([
  job({ title: 'Backend Software Engineer', skills: ['JavaScript', 'Kafka'] }),
  job({
    title: 'Data Analyst',
    role: 'data-analyst',
    cities: ['gurugram'],
    level: 'fresher',
    skills: ['SQL'],
  }),
  job({ title: 'C++ Developer', cities: ['noida', 'gurugram'], skills: ['C++'] }),
  job({
    title: 'Account Executive',
    role: 'sales',
    scope: 'remote-india',
    workMode: 'remote',
    cities: [],
    skills: ['CRM'],
    listedAt: daysAgo(60),
  }),
]);
const find = (filters: JobFilters, among = index) =>
  titles(among.search(filters, { number: 1, size: 20 }, NOW).jobs);

describe('searching by words', () => {
  it.each([
    ['sde', ['Backend Software Engineer']],
    ['software engineer bangalore', ['Backend Software Engineer']],
    ['kafka', ['Backend Software Engineer']],
    ['analysts', ['Data Analyst']],
    ['java', []],
    ['c++', ['C++ Developer']],
    ['wfh', ['Account Executive']],
    ['jobs in haryana', ['Data Analyst', 'C++ Developer']],
    ['plumber', []],
    ['analyst plumber', []],
  ])('finds "%s"', (query, expected) => {
    expect(find({ query }).sort()).toEqual([...expected].sort());
  });

  it('completes only the final word in interactive searches and respects filters', () => {
    const preview = (query: string) => find({ query, partial: true });
    expect(preview('data ana')).toEqual(['Data Analyst']);
    expect(preview('kaf')).toEqual(['Backend Software Engineer']);
    expect(preview('acm')).toHaveLength(4);
    expect(preview('dat analyst')).toEqual([]);
    expect(find({ query: 'ana', partial: true, workMode: 'remote' })).toEqual([]);
    expect(find({ query: 'ana' })).toEqual([]);
  });

  it('survives input that means nothing', () => {
    for (const query of ['"', '* OR (', '++', '-', '\\', '%27', '🙂']) {
      expect(() => find({ query })).not.toThrow();
    }
  });

  it('ignores filler words when they are all that was typed', () => {
    expect(find({ query: 'jobs in india' })).toHaveLength(4);
  });

  it('matches a phrase only where its words stand together', () => {
    const among = new JobIndex([
      job({ title: 'Full Stack Developer' }),
      job({ title: 'Stack Lead', skills: ['Full', 'Stack'] }),
    ]);
    expect(find({ query: 'fullstack' }, among)).toEqual(['Full Stack Developer']);
  });

  it('reads Hindi, and Latin letters with or without accents', () => {
    const among = new JobIndex([job({ title: 'हिंदी अनुवादक' }), job({ title: 'Café Manager' })]);
    expect(find({ query: 'अनुवादक' }, among)).toEqual(['हिंदी अनुवादक']);
    expect(find({ query: 'cafe' }, among)).toEqual(['Café Manager']);
  });

  it('puts titles that say it the same way first', () => {
    const among = new JobIndex([
      job({ title: 'Data Migration Analyst' }),
      job({ title: 'Account Manager' }),
      job({ title: 'Data Analyst', listedAt: daysAgo(4) }),
      job({ title: 'Accounting Manager', listedAt: daysAgo(4) }),
      ...Array.from({ length: 9 }, () => job({ title: 'Welder' })),
    ]);
    expect(find({ query: 'data analyst' }, among)).toEqual(['Data Analyst', 'Data Migration Analyst']);
    expect(find({ query: 'accounting' }, among)).toEqual(['Accounting Manager', 'Account Manager']);
  });

  it('puts a match in the title above one in the skills, and fades old jobs', () => {
    const among = new JobIndex([
      job({ title: 'Engineer', skills: ['React'] }),
      job({ title: 'React Engineer', listedAt: daysAgo(200) }),
      job({ title: 'React Engineer II', listedAt: daysAgo(2) }),
      ...Array.from({ length: 9 }, () => job({ title: 'Accountant' })),
    ]);
    expect(find({ query: 'react' }, among)).toEqual(['React Engineer II', 'Engineer', 'React Engineer']);
  });
});

describe('filtering', () => {
  it.each<[JobFilters, number]>([
    [{ market: 'delhi-ncr' }, 2],
    [{ workMode: 'remote' }, 1],
    [{ level: 'fresher' }, 1],
    [{ roles: ['sales'] }, 1],
    [{ roles: ['sales', 'data-analyst'] }, 2],
    [{ without: 'data, account' }, 2],
    [{ without: ' , c++' }, 3],
    [{ without: 'ngine' }, 4],
    [{ postedWithinDays: 7 }, 3],
    [{ company: 'acme' }, 4],
    [{ company: 'acme', market: 'nowhere' }, 0],
    [{ query: 'developer', market: 'delhi-ncr' }, 1],
  ])('%o', (filters, expected) => {
    expect(find(filters)).toHaveLength(expected);
  });

  it('counts a job once per region, even when it names two cities there', () => {
    expect(index.countByMarket({ market: 'pune' }, NOW)).toEqual([
      { market: 'delhi-ncr', jobs: 2 },
      { market: 'bengaluru', jobs: 1 },
    ]);
  });
});

it('shows jobs no employer vouches for only to those who ask', () => {
  const among = new JobIndex([
    job(),
    job({ title: 'Doubtful', verified: false }),
    job({ verified: false, credit: 'adzuna' }),
  ]);
  expect(find({}, among)).toEqual(['Software Engineer']);
  expect(find({ unverified: true }, among)).toHaveLength(3);
  expect(among.countUnverified({}, NOW)).toBe(1);
});

it('finds a role by what people call it, and not only by the title', () => {
  const among = new JobIndex([
    job({ title: 'SDE II', role: 'backend' }),
    job({ title: 'Design Engineer', role: 'mechanical' }),
    job({ title: 'Backend Developer', role: 'backend' }),
  ]);
  expect(find({ query: 'backend developer' }, among)).toEqual(['Backend Developer', 'SDE II']);
  expect([...among.countByRole({ roles: ['backend'] }, NOW)]).toEqual([
    ['backend', 2],
    ['mechanical', 1],
  ]);
});

it('finds jobs that may not be counted, and leaves them out of every number', () => {
  const among = new JobIndex([job(), job({ credit: 'adzuna' }), job({ credit: 'adzuna', cities: ['pune'] })]);
  expect(among.search({}, { number: 1, size: 9 }, NOW)).toMatchObject({ total: 3, counted: 1 });
  expect(among.countByMarket({}, NOW)).toEqual([
    { market: 'bengaluru', jobs: 1 },
    { market: 'pune', jobs: 0 },
  ]);
});

it('keeps the order it was given when there are no words to match', () => {
  expect(find({})).toEqual(titles([...index.jobs]));
});

it('pages through results without repeating or losing any', () => {
  const pages = [1, 2, 3].map((number) => index.search({}, { number, size: 3 }, NOW));
  expect(pages.map(({ jobs }) => jobs.length)).toEqual([3, 1, 0]);
  expect(new Set(pages.flatMap(({ jobs }) => jobs.map(({ id }) => id))).size).toBe(4);
  expect(pages[0]?.total).toBe(4);
});

describe('jobs like another', () => {
  const here = job({ title: 'Senior Data Analyst', role: 'data-analyst', cities: ['pune'], level: 'senior' });
  const among = new JobIndex([
    here,
    job({
      title: 'Data Engineer',
      role: 'data-analyst',
      company: at('Globex'),
      cities: ['pune'],
      level: 'mid',
    }),
    job({
      title: 'Data Analyst',
      role: 'data-analyst',
      company: at('Initech'),
      cities: ['pune'],
      level: 'senior',
    }),
    job({ title: 'Senior Data Analyst', role: 'data-analyst', cities: ['pune'], level: 'senior' }),
    job({ title: 'Data Analyst', role: 'finance', company: at('Umbrella') }),
  ]);

  it('come from other employers of the same role, closest first', () => {
    expect(among.similarTo(here.id, 5).map(({ company }) => company.name)).toEqual(['Initech', 'Globex']);
    expect(among.similarTo(here.id, 1)).toHaveLength(1);
    expect(among.similarTo('unknown', 5)).toEqual([]);
  });

  it('can be found from the address of one that is gone', () => {
    expect(among.nearestTo('data-analyst-initech-3f9a1c2b7d4e', 1)[0]?.company.name).toBe('Initech');
    expect(among.nearestTo('plumber-acme-3f9a1c2b7d4e', 3)).toEqual([]);
  });
});
