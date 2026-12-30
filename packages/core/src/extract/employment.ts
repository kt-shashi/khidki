import type { EmploymentType } from '../vocabulary.ts';

const RULES: readonly [EmploymentType, RegExp][] = [
  ['internship', /\bintern(?:s|ship)?\b/i],
  ['part-time', /\bpart[\s_-]*time\b/i],
  ['temporary', /\b(?:temp(?:orary)?|seasonal|fixed[\s_-]*term)\b/i],
  ['contract', /\b(?:contract(?:or|ual)?|freelance|consultant basis|c2h)\b/i],
  ['full-time', /\b(?:full[\s_-]*time|permanent|regular|employee)\b/i],
];

/** Map a source's own wording ("FullTime", "full_time", "Permanent") to one of ours. */
export function readEmploymentType(stated: string | null | undefined, title: string): EmploymentType | null {
  const spaced = (stated ?? '').replace(/([a-z])([A-Z])/g, '$1 $2');
  const fromField = RULES.find(([, pattern]) => pattern.test(spaced));
  if (fromField) return fromField[0];
  // A title is only trusted for the two types people always write out.
  if (/\bintern(?:ship)?\b/i.test(title)) return 'internship';
  return /\b(?:contract|freelance)\b(?!s?\s+manager)/i.test(title) ? 'contract' : null;
}
