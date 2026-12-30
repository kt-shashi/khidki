import {
  LEVELS,
  ROLES,
  ROLE_GROUP_IDS,
  WORK_MODES,
  citiesInMarket,
  rolesIn,
  type Role,
} from '@khidki/core/browser';
import type { JobFilters } from './job-index.ts';

/** The names used in addresses, such as `/search/?q=react&place=pune&role=backend`. */
export const PARAMS = {
  query: 'q',
  market: 'place',
  workMode: 'mode',
  roles: 'role',
  without: 'not',
  level: 'level',
  postedWithinDays: 'within',
  unverified: 'all',
} as const satisfies Partial<Record<keyof JobFilters, string>>;

/** A whole field at once: `field=software` stands for every role in it. */
export const FIELD = 'field';

export const PAGE_SIZE = 25;
const LONGEST_QUERY = 120;
export const WITHIN_DAYS = [1, 3, 7, 30] as const;

export interface SearchState {
  filters: JobFilters;
  page: number;
}

const oneOf = <T extends string>(allowed: readonly T[], value: string | undefined): T | undefined =>
  allowed.find((option) => option === value);

/** Fields had other names before there were roles, and old links still use them. */
const fieldRoles = (field: string): Role[] => {
  if (field === 'engineering') return [...rolesIn('software'), ...rolesIn('core')];
  const group = oneOf(ROLE_GROUP_IDS, field);
  return group ? rolesIn(group) : [];
};

function readRoles(params: URLSearchParams): Role[] | undefined {
  const wanted = new Set<string>([
    ...params.getAll(PARAMS.roles),
    ...params.getAll(FIELD).flatMap(fieldRoles),
  ]);
  const roles = ROLES.filter((role) => wanted.has(role));
  return roles.length > 0 ? roles : undefined;
}

/** Read a search from an address. Anything unknown is ignored, never passed on. */
export function parseSearch(params: URLSearchParams): SearchState {
  const read = (name: string) => params.get(name)?.trim() || undefined;
  const market = read(PARAMS.market);
  const within = Number(read(PARAMS.postedWithinDays));
  const page = Number(read('page'));

  const filters: JobFilters = {
    query: read(PARAMS.query)?.slice(0, LONGEST_QUERY),
    market: market && citiesInMarket(market).length > 0 ? market : undefined,
    workMode: oneOf(WORK_MODES, read(PARAMS.workMode)),
    roles: readRoles(params),
    without: read(PARAMS.without)?.slice(0, LONGEST_QUERY),
    level: oneOf(LEVELS, read(PARAMS.level)),
    postedWithinDays: WITHIN_DAYS.find((days) => days === within),
    unverified: read(PARAMS.unverified) === '1' || undefined,
  };
  return { filters, page: Number.isInteger(page) && page > 1 ? page : 1 };
}

/** A field with every role chosen is written as one word, to keep addresses short. */
function writeRoles(params: URLSearchParams, roles: readonly Role[]) {
  for (const group of ROLE_GROUP_IDS) {
    const inGroup = rolesIn(group);
    const chosen = inGroup.filter((role) => roles.includes(role));
    if (inGroup.length > 1 && chosen.length === inGroup.length) params.append(FIELD, group);
    else for (const role of chosen) params.append(PARAMS.roles, role);
  }
}

/** The address of a search, without empty parts. */
export function searchPath(filters: JobFilters, page = 1): `/search/${string}` {
  const params = new URLSearchParams();
  for (const [key, name] of Object.entries(PARAMS)) {
    const value = filters[key as keyof typeof PARAMS];
    if (key === 'roles') writeRoles(params, filters.roles ?? []);
    else if (value === true) params.set(name, '1');
    else if (value !== undefined && value !== '') params.set(name, String(value));
  }
  if (page > 1) params.set('page', String(page));
  const query = params.toString();
  return query ? `/search/?${query}` : '/search/';
}

export const isFiltered = (filters: JobFilters) =>
  Object.values(filters).some((value) => value !== undefined);
