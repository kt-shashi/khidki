import {
  CREDITED,
  ROLE_GROUPS,
  ROLE_GROUP_IDS,
  marketName,
  roleName,
  rolesIn,
  type Role,
} from '@khidki/core/browser';
import type { JobFilters } from '@khidki/search';
import { plural } from '@/lib/format';

const LEVEL_WORDS = {
  fresher: 'open to freshers',
  mid: '1–4 years of experience',
  senior: '5–7 years of experience',
  lead: '8 or more years, or a lead role',
} as const;

const capitalised = (text: string) => text.replace(/^./, (letter) => letter.toUpperCase());

/** "Backend" reads better as "backend" inside a sentence, unlike "SAP", "DevOps" and "Android". */
const inSentence = (name: string) =>
  /^(?:Android|DevOps|[A-Z]{2})/.test(name) ? name : name.replace(/^./, (letter) => letter.toLowerCase());

/** One role, two roles or one whole field by name. Null when naming them would take too long. */
function nameRoles(roles: readonly Role[]): string | null {
  const field = ROLE_GROUP_IDS.find(
    (group) => roles.length === rolesIn(group).length && rolesIn(group).every((role) => roles.includes(role)),
  );
  if (field) return field === 'other' ? null : inSentence(ROLE_GROUPS[field].label);
  return roles.length <= 2 ? roles.map((role) => inSentence(roleName(role))).join(' or ') : null;
}

/**
 * Say a search back in plain words: "312 hybrid jobs for “react” in Bengaluru".
 * Until the jobs are counted, `counted` is null: "Hybrid jobs for “react” in Bengaluru".
 * `total` is higher when some of the jobs found may not be counted.
 */
export function describeSearch(
  filters: JobFilters,
  counted: number | null,
  total: number | null = counted,
): string {
  const more = (total ?? 0) > (counted ?? 0);
  const uncounted = counted === null || (more && counted === 0);
  const { query, market, workMode, roles, without, level, postedWithinDays } = filters;
  const kind = [
    workMode === 'onsite' ? 'in-office' : workMode,
    roles && nameRoles(roles),
    level === 'intern' ? 'internship' : 'job',
  ]
    .filter(Boolean)
    .join(' ');

  const phrase = [
    uncounted ? capitalised(`${kind}s`) : plural(counted, kind),
    query && `for “${query}”`,
    roles && !nameRoles(roles) && `in ${roles.length} roles`,
    market && `in ${marketName(market)}`,
    without && `without “${without}”`,
    postedWithinDays &&
      (postedWithinDays === 1 ? 'from the last day' : `from the last ${postedWithinDays} days`),
  ]
    .filter(Boolean)
    .join(' ');
  const said = level && level !== 'intern' ? `${phrase}, ${LEVEL_WORDS[level]}` : phrase;
  if (!more) return said;
  return `${said}${uncounted ? '' : ', and more'} through ${CREDITED.adzuna.name}`;
}
