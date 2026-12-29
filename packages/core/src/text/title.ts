import { tidy } from './html.ts';

/**
 * Codes such as "R01575722", "JR-10293" or "Job ID: 88213" that only mean
 * something inside the employer. Four bare digits are left alone: they are
 * usually a year.
 */
const CODE = String.raw`(?:job\s*(?:id|code)\s*[:#-]?\s*\d{4,}|(?:R|JR|REQ|ID)[-_#]?\d{4,}|\d{5,})(?:[-_]\d+)?`;
const AT_END = new RegExp(String.raw`\s*(?:[-–—|:,/]\s*${CODE}|[([]\s*${CODE}\s*[)\]])\s*$`, 'i');
const AT_START = new RegExp(String.raw`^\s*(?:${CODE}\s*[-–—|:]\s*|[([]\s*${CODE}\s*[)\]]\s*)`, 'i');

/** A title as a person would say it, without the employer's filing codes. */
export function cleanTitle(title: string): string {
  const text = tidy(title);
  return text.replace(AT_END, '').replace(AT_START, '') || text;
}
