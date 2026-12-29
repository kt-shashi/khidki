import { tidy } from './html.ts';

/** Words employers add to the name of their page rather than their own: "Rubrik Job Board". */
const PAGE_WORDS =
  /\s*(?:[-–|(]\s*)?(?:job board|careers?(?: page| site)?|jobs|production|external|open positions)\s*\)?\s*$/i;

export function cleanCompany(name: string): string {
  const text = tidy(name);
  return text.replace(PAGE_WORDS, '') || text;
}
