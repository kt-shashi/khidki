import { describe, expect, it } from 'vitest';
import { choicesFor, placeChoice } from './choices';
import { describeSearch } from './describe';
import { isFiltered, parseSearch, searchPath } from '@khidki/search';
import { PORTALS, portalHref } from './portals';

const read = (query: string) => parseSearch(new URLSearchParams(query));

describe('parseSearch', () => {
  it('reads every filter from an address', () => {
    expect(
      read(
        '?q=+react+&place=delhi-ncr&mode=hybrid&role=backend&role=nonsense&role=ai&not=intern&level=fresher&within=7&page=3',
      ),
    ).toEqual({
      filters: {
        query: 'react',
        market: 'delhi-ncr',
        workMode: 'hybrid',
        roles: ['backend', 'ai'],
        without: 'intern',
        level: 'fresher',
        postedWithinDays: 7,
      },
      page: 3,
    });
  });

  it('ignores what it does not know', () => {
    const { filters, page } = read('?place=atlantis&mode=telepathy&within=9999&page=-2&x=y');
    expect(isFiltered(filters)).toBe(false);
    expect(page).toBe(1);
  });

  it('takes the first of repeated values and caps long ones', () => {
    expect(read('?q=a&q=b').filters.query).toBe('a');
    expect(read(`?q=${'x'.repeat(500)}`).filters.query).toHaveLength(120);
  });
});

it('writes a whole field as one word, and still reads the names fields had before', () => {
  const { filters } = read('?field=people&role=backend');
  expect(filters.roles).toEqual(['backend', 'recruiting', 'hr']);
  expect(searchPath(filters)).toBe('/search/?role=backend&field=people');
  expect(read('?field=engineering').filters.roles).toContain('mechanical');
  expect(read('?field=nonsense').filters.roles).toBeUndefined();
});

it('writes addresses that read back as the same search', () => {
  const filters = { query: 'c++ & rust', market: 'pune', postedWithinDays: 3 };
  const path = searchPath(filters, 2);
  expect(path).toMatch(/^\/search\/\?/);
  expect(read(path.replace('/search/', ''))).toMatchObject({ filters, page: 2 });
  expect(searchPath({})).toBe('/search/');
});

it.each([
  [{}, 1, '1 job'],
  [{ query: 'react', market: 'bengaluru' }, 1234, '1,234 jobs for “react” in Bengaluru'],
  [{ workMode: 'remote', roles: ['backend'] } as const, 5, '5 remote backend jobs'],
  [{ level: 'intern', market: 'delhi-ncr' } as const, 2, '2 internships in Delhi NCR'],
  [{ level: 'fresher', postedWithinDays: 1 } as const, 9, '9 jobs from the last day, open to freshers'],
  [{ roles: ['devops', 'backend', 'qa'], market: 'pune' } as const, 8, '8 jobs in 3 roles in Pune'],
  [
    { roles: ['devops', 'backend'], without: 'lead' } as const,
    8,
    '8 DevOps and cloud or backend jobs without “lead”',
  ],
  [{ workMode: 'onsite', roles: ['recruiting', 'hr'] } as const, 3, '3 in-office people and HR jobs'],
])('says a search back in plain words: %o', (filters, total, expected) => {
  expect(describeSearch(filters, total)).toBe(expected);
});

it('says that there are more jobs than it may count', () => {
  expect(describeSearch({ market: 'pune' }, 12, 30)).toBe('12 jobs in Pune, and more through Adzuna');
  expect(describeSearch({ market: 'pune' }, 0, 30)).toBe('Jobs in Pune through Adzuna');
  expect(describeSearch({ market: 'pune' }, 0, 0)).toBe('0 jobs in Pune');
});

it('describes a search before the jobs are counted', () => {
  expect(describeSearch({ query: 'react', workMode: 'hybrid' }, null)).toBe('Hybrid jobs for “react”');
  expect(describeSearch({}, null)).toBe('Jobs');
});

describe('the choices of the search form', () => {
  it('name places with their jobs, and keep the chosen one at zero', () => {
    const { value, options } = placeChoice('pune', [{ market: 'delhi-ncr', jobs: 1234 }]);
    expect(value).toBe('pune');
    expect(options.map(({ label, count }) => [label, count])).toEqual([
      ['Delhi NCR', '1,234'],
      ['Pune', undefined],
    ]);
    expect(placeChoice(undefined, []).options).toEqual([]);
  });

  it('remember what was chosen', () => {
    const values = choicesFor({ level: 'mid', postedWithinDays: 7 }).map(({ value }) => value);
    expect(values).toEqual(['mid', '', '7']);
  });
});

describe('links to other sites', () => {
  const portal = (name: string) => PORTALS.find((entry) => entry.name === name) ?? PORTALS[0]!;

  it('carries the search along where that is allowed', () => {
    expect(portalHref(portal('Indeed'), 'data analyst', 'delhi-ncr')).toBe(
      'https://in.indeed.com/jobs?q=data+analyst&l=Delhi',
    );
    expect(portalHref(portal('Foundit'), 'React Native', 'pune')).toBe(
      'https://www.foundit.in/search/react-native-jobs-in-pune',
    );
  });

  it('opens the front page of sites that restrict deeper links', () => {
    expect(portalHref(portal('Naukri'), 'react', 'pune')).toBe('https://www.naukri.com/');
    expect(portalHref(portal('LinkedIn'), 'react', 'pune')).toBe('https://www.linkedin.com/jobs/');
  });

  it('opens the front page when there is nothing to search for', () => {
    expect(portalHref(portal('Foundit'), undefined, 'pune')).toBe('https://www.foundit.in/');
    expect(portalHref(portal('Foundit'), '++', 'pune')).toBe('https://www.foundit.in/');
  });
});
