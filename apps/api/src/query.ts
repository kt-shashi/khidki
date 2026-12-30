import { LEVELS, ROLES, ROLE_GROUP_IDS, WORK_MODES, citiesInMarket } from '@khidki/core/browser';
import { FIELD, PARAMS, WITHIN_DAYS, parseSearch, type JobFilters } from '@khidki/search';

export const MOST_JOBS = 50;
const USUAL_JOBS = 20;

export interface Query {
  filters: JobFilters;
  page: number;
  size: number;
}

/** A question the API does not understand. Agents correct themselves when told what would have worked. */
export class QueryError extends Error {
  override name = 'QueryError';
}

const LISTS: Record<string, readonly string[]> = {
  [PARAMS.roles]: ROLES,
  [FIELD]: ROLE_GROUP_IDS,
  [PARAMS.level]: LEVELS,
  [PARAMS.workMode]: WORK_MODES,
  [PARAMS.postedWithinDays]: WITHIN_DAYS.map(String),
};
const KNOWN = new Set<string>([
  ...Object.keys(LISTS),
  PARAMS.query,
  PARAMS.market,
  PARAMS.without,
  'page',
  'limit',
]);

function wholeNumber(params: URLSearchParams, name: string, usual: number, most: number): number {
  const text = params.get(name);
  if (text === null) return usual;
  const value = Number(text);
  if (!Number.isInteger(value) || value < 1 || value > most) {
    throw new QueryError(`"${name}" must be a whole number from 1 to ${most}.`);
  }
  return value;
}

/**
 * The same words as in the site's own addresses, but strict. The site ignores
 * what it does not know; an agent would take the wrong jobs for the right ones.
 */
export function readQuery(params: URLSearchParams): Query {
  for (const [name, value] of params) {
    if (!KNOWN.has(name)) {
      throw new QueryError(`Unknown parameter "${name}". Known ones: ${[...KNOWN].join(', ')}.`);
    }
    if (LISTS[name] && !LISTS[name].includes(value)) {
      throw new QueryError(`Unknown ${name} "${value}". Known ones: ${LISTS[name].join(', ')}.`);
    }
  }
  const place = params.get(PARAMS.market);
  if (place && citiesInMarket(place).length === 0) {
    throw new QueryError(`Unknown place "${place}". GET /places lists the known ones.`);
  }
  return {
    filters: parseSearch(params).filters,
    page: wholeNumber(params, 'page', 1, 1000),
    size: wholeNumber(params, 'limit', USUAL_JOBS, MOST_JOBS),
  };
}
