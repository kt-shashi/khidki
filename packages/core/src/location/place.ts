import type { Scope, WorkMode } from '../vocabulary.ts';
import { tidy } from '../text/html.ts';
import { isWorkAbroad } from './abroad.ts';
import { CITIES, STATES, type City } from './cities.ts';
import { meansAsiaPacific, meansWorldwide, namesForeignCountry, namesForeignPlace } from './regions.ts';

export interface PlaceInput {
  title: string;
  locations: { text: string; country?: string | null | undefined }[];
  remoteRegions: string[];
  workMode?: WorkMode | null | undefined;
  /** Plain text of the posting. Read for "US only" style limits on remote work. */
  description: string;
  /** Set when the employer hires in India by default, so a bare "Remote" means remote in India. */
  indianEmployer?: boolean;
}

export interface Placement {
  scope: Scope;
  workMode: WorkMode;
  cities: string[];
}

const INDIA = /\b(?:india|bharat)\b/i;
const STATE = new RegExp(`\\b(?:${STATES.join('|')})\\b`, 'i');
const REMOTE = /\b(?:remote(?:ly)?|work from home|wfh|telecommute|distributed)\b/i;
const HYBRID = /\bhybrid\b/i;

/** "(Remote)" or "- Remote" at the end of a title, but not "Remote Sensing Engineer". */
const TITLE_REMOTE = /(?:[([|,–-]\s*(?:100%\s*|fully\s*)?remote\b)|\bremote[)\]]?\s*$/i;
const HYBRID_POLICY =
  /\bhybrid\s+(?:work|working|model|role|position|schedule|set-?up|mode|environment|policy|office)\b/i;

/** Postings call themselves "remote" and then limit where people may live. */
const RESIDENCE_LIMIT = [
  /\b(?:must|need to|required to|have to|should)\b[^.]{0,60}\b(?:based|located|reside|residing|live|living|authori[sz]ed|eligible)\b[^.]{0,60}(?:\bUSA?\b|\bU\.S\.|\bUnited States\b|\bCanada\b|\bUK\b|\bUnited Kingdom\b|\bEurope\b|\bEU\b|\bAustralia\b|\bLatin America\b)/,
  /(?:\bUSA?\b|\bU\.S\.|\bUnited States\b|\bUK\b|\bEU\b|\bCanada\b)[- ](?:only|based only|citizens?(?:hip)?|persons?|residents?(?: only)?)\b/,
  /\bauthori[sz](?:ed|ation) to work in (?:the )?(?:US\b|U\.S\.|United States|UK\b|United Kingdom|EU\b|Canada)/i,
  /\bsecurity clearance\b/i,
];

const LONGEST_LOCATION = 500;
const SEPARATOR = /\s*(?:;|\||•|·|\n|\/|&|\bor\b|\band\b)\s*/i;

const SPELLINGS = new Map<string, City>();
for (const city of CITIES) {
  for (const spelling of [city.name, ...(city.aliases ?? [])]) SPELLINGS.set(spelling.toLowerCase(), city);
}
const CITY = new RegExp(
  `(?<![\\p{L}])(?:${[...SPELLINGS.keys()].sort((a, b) => b.length - a.length).join('|')})(?![\\p{L}])`,
  'giu',
);

function isIndiaCode(country: string): boolean {
  return /^(?:in|ind|india)$/i.test(country.trim());
}

/** Cities named in one piece of text. Shared names need another sign of India beside them. */
export function citiesIn(text: string, knownIndian = false): string[] {
  const certain = knownIndian || INDIA.test(text) || STATE.test(text);
  const found = new Set<string>();
  for (const match of text.matchAll(CITY)) {
    const city = SPELLINGS.get(match[0].toLowerCase());
    if (city && (certain || !city.ambiguous)) found.add(city.slug);
  }
  return [...found];
}

interface Segment {
  text: string;
  indian: boolean;
  cities: string[];
}

function readSegment(text: string, country: string | null | undefined): Segment {
  if (country) {
    // Some employers attach their Indian office's address to jobs labelled "Santa Clara".
    // The label is what applicants see, so it wins.
    const contradicted = namesForeignPlace(text) && !INDIA.test(text);
    const indian = isIndiaCode(country) && !contradicted;
    return { text, indian, cities: indian ? citiesIn(text, true) : [] };
  }
  if (INDIA.test(text)) return { text, indian: true, cities: citiesIn(text, true) };
  if (namesForeignPlace(text)) return { text, indian: false, cities: [] };

  const cities = citiesIn(text);
  return { text, indian: cities.length > 0 || STATE.test(text), cities };
}

function limitsResidence(description: string): boolean {
  return RESIDENCE_LIMIT.some((pattern) => pattern.test(description));
}

/**
 * Decide whether someone in India can do this job, and from where.
 * Returns null when nothing in the posting says they can: a wrong "yes" wastes
 * an applicant's evening, so silence counts as "no".
 */
export function placeJob(input: PlaceInput): Placement | null {
  const segments = input.locations.flatMap(({ text, country }) =>
    country
      ? [readSegment(text, country)]
      : tidy(text)
          .slice(0, LONGEST_LOCATION)
          .split(SEPARATOR)
          .filter(Boolean)
          .map((part) => readSegment(part, null)),
  );
  const indian = segments.filter((segment) => segment.indian);
  const cities = [...new Set(indian.flatMap((segment) => segment.cities))];

  const remoteSomewhere =
    input.workMode === 'remote' ||
    (input.workMode == null &&
      (segments.some((segment) => REMOTE.test(segment.text)) || TITLE_REMOTE.test(input.title)));

  if (indian.length > 0) {
    const workMode = input.workMode ?? inferMode(indian, input);
    // Someone hired in India to work on site elsewhere would have to emigrate.
    if (workMode !== 'remote' && isWorkAbroad(input.title, input.description)) return null;
    return { scope: workMode === 'remote' ? 'remote-india' : 'india', workMode, cities };
  }

  if (!remoteSomewhere) return null;

  const regions = [...input.remoteRegions, ...segments.map((segment) => segment.text)];
  const remote = (scope: Scope): Placement => ({ scope, workMode: 'remote', cities: [] });

  if (input.remoteRegions.some((region) => INDIA.test(region)) || INDIA.test(input.title)) {
    return remote('remote-india');
  }
  if (limitsResidence(input.description) || namesForeignCountry(input.title)) return null;
  if (regions.some(meansAsiaPacific)) return remote('remote-apac');
  if (regions.some(meansWorldwide)) return remote('remote-worldwide');

  const saysNothing = !regions.some(namesForeignPlace);
  return input.indianEmployer && saysNothing ? remote('remote-india') : null;
}

function inferMode(indian: Segment[], input: PlaceInput): WorkMode {
  if (indian.some((segment) => REMOTE.test(segment.text)) || TITLE_REMOTE.test(input.title)) return 'remote';
  if (indian.some((segment) => HYBRID.test(segment.text)) || HYBRID.test(input.title)) return 'hybrid';
  // A posting that names an office and says nothing else is treated as office work.
  return HYBRID_POLICY.test(input.description) ? 'hybrid' : 'onsite';
}
