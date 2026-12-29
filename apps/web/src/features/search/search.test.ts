import { describe, expect, it } from 'vitest';
import { describeSearch } from './describe';
import { isFiltered, parseSearch, searchHref } from './filters';
import { PORTALS, portalHref } from './portals';

describe('parseSearch', () => {
  it('reads every filter from an address', () => {
    expect(
      parseSearch({
        q: ' react ',
        place: 'delhi-ncr',
        mode: 'hybrid',
        field: 'data',
        level: 'fresher',
        within: '7',
        page: '3',
      }),
    ).toEqual({
      filters: {
        query: 'react',
        market: 'delhi-ncr',
        workMode: 'hybrid',
        category: 'data',
        level: 'fresher',
        postedWithinDays: 7,
      },
      page: 3,
    });
  });

  it('ignores what it does not know', () => {
    const { filters, page } = parseSearch({
      place: 'atlantis',
      mode: 'telepathy',
      within: '9999',
      page: '-2',
      x: 'y',
    });
    expect(isFiltered(filters)).toBe(false);
    expect(page).toBe(1);
  });

  it('takes the first of repeated values and caps long ones', () => {
    expect(parseSearch({ q: ['a', 'b'] }).filters.query).toBe('a');
    expect(parseSearch({ q: 'x'.repeat(500) }).filters.query).toHaveLength(120);
  });
});

it('writes addresses that read back as the same search', () => {
  const filters = { query: 'c++ & rust', market: 'pune', postedWithinDays: 3 };
  const href = searchHref(filters, 2);
  const params = Object.fromEntries(new URL(href, 'https://x.test').searchParams);
  expect(parseSearch(params)).toMatchObject({ filters, page: 2 });
  expect(searchHref({})).toBe('/');
});

it.each([
  [{}, 1, '1 job'],
  [{ query: 'react', market: 'bengaluru' }, 1234, '1,234 jobs for “react” in Bengaluru'],
  [{ workMode: 'remote', category: 'data' } as const, 5, '5 remote data and AI jobs'],
  [{ level: 'intern', market: 'delhi-ncr' } as const, 2, '2 internships in Delhi NCR'],
  [{ level: 'fresher', postedWithinDays: 1 } as const, 9, '9 jobs from the last day, open to freshers'],
  [{ workMode: 'onsite', category: 'people' } as const, 3, '3 in-office people and HR jobs'],
])('says a search back in plain words: %o', (filters, total, expected) => {
  expect(describeSearch(filters, total)).toBe(expected);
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
