import type { Level } from '../vocabulary.ts';

export interface Experience {
  minYears: number | null;
  maxYears: number | null;
}

const YEARS = String.raw`(?:years?|yrs?)\b\.?`;
const RANGE = new RegExp(String.raw`(\d{1,2})\s*\+?\s*(?:-|–|—|to)\s*(\d{1,2})\s*\+?\s*${YEARS}`, 'gi');
const MINIMUM = new RegExp(String.raw`(\d{1,2})\s*(?:\+|plus|or more)?\s*${YEARS}`, 'gi');

/** "Our 20 years of experience" describes the company, not the candidate. */
const ABOUT_COMPANY =
  /\b(?:our|we have|we've|founded|company|over the (?:past|last)|for (?:over|more than)|history|partner to|provider of|trusted|leading|combined|heritage)\b/i;
const ABOUT_CANDIDATE =
  /\b(?:experience|exp|experienced|expertise|background|working|hands-on|track record)\b/i;
/** Few jobs ask for more. Beyond this a figure usually describes the employer. */
const MOST_YEARS = 15;
const MOST_YEARS_FOR_LEADERS = 25;

const INTERN = /\b(?:intern|interns|internship|trainee|apprentice(?:ship)?)\b/i;
const FRESHER = /\b(?:fresher|freshers|graduate|new grad|entry[- ]level|campus|associate trainee)\b/i;
const LEAD =
  /\b(?:lead|staff|principal|distinguished|architect|head|director|vp|vice president|chief|manager|avp|svp|gm)\b/i;
const SENIOR = /\b(?:senior|sr\.?|specialist ii+|iii|iv)(?=\s|,|$|\))/i;
/** "Account manager" and similar titles name a craft, not a seniority. */
const MANAGER_IN_NAME_ONLY =
  /\b(?:account|product|program|project|community|social media|office|relationship|customer success|key account|area sales|sales|territory|success|content|campaign)\s+manager\b/i;

const isLeadTitle = (title: string) => LEAD.test(title.replace(MANAGER_IN_NAME_ONLY, ''));

const LONGEST_SENTENCE = 300;

/** The sentence a match sits in, or as much of it as a sentence should need. */
function sentenceAround(text: string, index: number, length: number): string {
  const before = text.slice(Math.max(0, index - LONGEST_SENTENCE), index);
  const after = text.slice(index + length, index + length + LONGEST_SENTENCE);
  const start = Math.max(before.lastIndexOf('\n'), before.lastIndexOf('. ')) + 1;
  const end = after.search(/\n|\. /);
  return before.slice(start) + text.slice(index, index + length) + (end < 0 ? after : after.slice(0, end));
}

/**
 * Read the years of experience a posting asks for. When several figures appear
 * ("5+ years overall, 2+ in Go") the largest minimum is the real bar.
 */
export function readExperience(text: string, title: string): Experience {
  const most = isLeadTitle(title) ? MOST_YEARS_FOR_LEADERS : MOST_YEARS;
  const found: { min: number; max: number | null }[] = [];

  const consider = (match: RegExpMatchArray, min: number, max: number | null) => {
    const sentence = sentenceAround(text, match.index ?? 0, match[0].length);
    if (!ABOUT_CANDIDATE.test(sentence) || ABOUT_COMPANY.test(sentence)) return;
    if (min > most || (max !== null && (max > most || max < min))) return;
    found.push({ min, max });
  };

  for (const match of text.matchAll(RANGE)) consider(match, Number(match[1]), Number(match[2]));
  if (found.length === 0) {
    for (const match of text.matchAll(MINIMUM)) consider(match, Number(match[1]), null);
  }

  const bar = found.reduce<(typeof found)[number] | null>(
    (highest, next) => (highest === null || next.min > highest.min ? next : highest),
    null,
  );
  return { minYears: bar?.min ?? null, maxYears: bar?.max ?? null };
}

/** The seniority band used by the experience filter. Stated years win over the title. */
export function readLevel(
  title: string,
  employmentType: string | null,
  experience: Experience,
): Level | null {
  if (INTERN.test(title) || employmentType === 'internship') return 'intern';
  if (experience.minYears !== null) {
    if (experience.minYears <= 1 && (experience.maxYears ?? 0) <= 2) return 'fresher';
    if (experience.minYears <= 4) return 'mid';
    return experience.minYears <= 7 ? 'senior' : 'lead';
  }
  if (FRESHER.test(title)) return 'fresher';
  if (isLeadTitle(title)) return 'lead';
  if (SENIOR.test(title)) return 'senior';
  return null;
}
