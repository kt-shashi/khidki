import { tidy } from './html.ts';

/** Words employers add to the name of their page rather than their own: "Rubrik Job Board". */
const PAGE_WORDS =
  /\s*(?:[-–|(]\s*)?(?:job board|careers?(?: page| site)?|jobs|production|external|internal|open positions)\s*\)?\s*$/i;

/** "Cashfree Payments India Private Limited" is how a contract names a company, not how people do. */
const LEGAL_FORM = /,?\s+(?:private limited|pvt\.?\s*ltd\.?|limited|ltd\.?|llp|inc\.?|llc|gmbh)\s*$/i;

export function cleanCompany(name: string): string {
  const text = tidy(name);
  return text.replace(PAGE_WORDS, '').replace(LEGAL_FORM, '') || text;
}
