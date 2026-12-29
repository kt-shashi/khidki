/**
 * Postings that collect resumes for some later day. There is no job behind
 * them, and people deserve to know that before they spend an evening applying.
 */
const NO_VACANCY =
  /\btalent (?:pool|community|network|pipeline)\b|\b(?:general|open|speculative|spontaneous) application\b|\bexpressions? of interest\b|\bregister your interest\b|\bfuture (?:opportunit(?:y|ies)|roles?|openings?|hiring|consideration)\b|\bdon['’]?t see (?:the|what|a)\b|\bno roles that match\b|\bsubmit your (?:resume|cv)\b/i;

/** Pages an employer uses for itself, published by mistake. */
const NOT_PUBLIC =
  /\binternal (?:use|applicants?|candidates?) only\b|\bemployee referral\b|\btest (?:job|posting|requisition)\b|\bdo not apply\b/i;

export function isRealOpening(title: string): boolean {
  return !NO_VACANCY.test(title) && !NOT_PUBLIC.test(title);
}
