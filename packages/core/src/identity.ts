import { createHash } from 'node:crypto';
import type { Scope } from './vocabulary.ts';

const ID_LENGTH = 12;

function digest(...parts: string[]): string {
  return createHash('sha256').update(parts.join('\u0000')).digest('hex').slice(0, ID_LENGTH);
}

/** Stable across runs, so a job keeps its address for as long as it is open. */
export function jobId(source: string, board: string, externalId: string): string {
  return digest(source, board.toLowerCase(), externalId);
}

const LEGAL_SUFFIX =
  /\b(?:private limited|pvt\.? ltd\.?|pvt|limited|ltd\.?|llp|inc\.?|incorporated|llc|corp(?:oration)?\.?|gmbh|co|technologies|technology|software|labs|india)\b/gi;

/** "Acme Technologies Pvt. Ltd." and "Acme" are the same employer. */
export function companyKey(name: string): string {
  const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  return plain(name.replace(LEGAL_SUFFIX, ' ')) || plain(name);
}

function titleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/\b(?:remote|hybrid|on-?site|india|bengaluru|bangalore|work from home)\b/g, ' ')
    .replace(/[^\p{L}\p{N}+#]+/gu, ' ')
    .trim();
}

/** The same role from two sources shares a fingerprint, so only one copy is listed. */
export function jobFingerprint(job: {
  company: string;
  title: string;
  scope: Scope;
  cities: string[];
}): string {
  const place = job.cities.length > 0 ? [...job.cities].sort().join(',') : job.scope;
  return digest(companyKey(job.company), titleKey(job.title), place);
}
