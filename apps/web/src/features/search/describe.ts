import { CREDITED, marketName } from '@khidki/core/browser';
import type { JobFilters } from '@khidki/search';
import { CATEGORY_LABELS, plural } from '@/lib/format';

const LEVEL_WORDS = {
  fresher: 'open to freshers',
  mid: '1–4 years of experience',
  senior: '5–7 years of experience',
  lead: '8 or more years, or a lead role',
} as const;

const capitalised = (text: string) => text.replace(/^./, (letter) => letter.toUpperCase());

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
  const { query, market, workMode, category, level, postedWithinDays } = filters;
  const kind = [
    workMode === 'onsite' ? 'in-office' : workMode,
    category && category !== 'other'
      ? CATEGORY_LABELS[category].replace(/^[A-Z](?![A-Z])/, (letter) => letter.toLowerCase())
      : null,
    level === 'intern' ? 'internship' : 'job',
  ]
    .filter(Boolean)
    .join(' ');

  const phrase = [
    uncounted ? capitalised(`${kind}s`) : plural(counted, kind),
    query && `for “${query}”`,
    market && `in ${marketName(market)}`,
    postedWithinDays &&
      (postedWithinDays === 1 ? 'from the last day' : `from the last ${postedWithinDays} days`),
  ]
    .filter(Boolean)
    .join(' ');
  const said = level && level !== 'intern' ? `${phrase}, ${LEVEL_WORDS[level]}` : phrase;
  if (!more) return said;
  return `${said}${uncounted ? '' : ', and more'} through ${CREDITED.adzuna.name}`;
}
