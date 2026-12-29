import { CATEGORIES, LEVELS, WORK_MODES, citiesInMarket } from '@khidki/core';
import type { JobFilters } from '@khidki/db';

/** The names used in addresses, such as `/?q=react&place=pune&level=fresher`. */
export const PARAMS = {
  query: 'q',
  market: 'place',
  workMode: 'mode',
  category: 'field',
  level: 'level',
  postedWithinDays: 'within',
} as const satisfies Partial<Record<keyof JobFilters, string>>;

export const PAGE_SIZE = 25;
const LAST_PAGE = 400;
const LONGEST_QUERY = 120;
export const WITHIN_DAYS = [1, 3, 7, 30] as const;

type SearchParams = Record<string, string | string[] | undefined>;

export interface SearchState {
  filters: JobFilters;
  page: number;
}

const oneOf = <T extends string>(allowed: readonly T[], value: string | undefined): T | undefined =>
  allowed.find((option) => option === value);

/** Read filters from an address. Anything unknown is ignored, never passed on. */
export function parseSearch(params: SearchParams): SearchState {
  const read = (name: string) => {
    const value = params[name];
    return (Array.isArray(value) ? value[0] : value)?.trim() || undefined;
  };
  const market = read(PARAMS.market);
  const within = Number(read(PARAMS.postedWithinDays));
  const page = Number(read('page'));

  const filters: JobFilters = {
    query: read(PARAMS.query)?.slice(0, LONGEST_QUERY),
    market: market && citiesInMarket(market).length > 0 ? market : undefined,
    workMode: oneOf(WORK_MODES, read(PARAMS.workMode)),
    category: oneOf(CATEGORIES, read(PARAMS.category)),
    level: oneOf(LEVELS, read(PARAMS.level)),
    postedWithinDays: WITHIN_DAYS.find((days) => days === within),
  };
  return { filters, page: Number.isInteger(page) && page > 1 ? Math.min(page, LAST_PAGE) : 1 };
}

/** The address of a search, without empty parameters. */
export function searchHref(filters: JobFilters, page = 1): `/?${string}` | '/' {
  const params = new URLSearchParams();
  for (const [key, name] of Object.entries(PARAMS)) {
    const value = filters[key as keyof typeof PARAMS];
    if (value !== undefined && value !== '') params.set(name, String(value));
  }
  if (page > 1) params.set('page', String(page));
  const query = params.toString();
  return query ? `/?${query}` : '/';
}

export const isFiltered = (filters: JobFilters) =>
  Object.values(filters).some((value) => value !== undefined);
