/** The words Khidki uses for a job. Plain data only, so that a browser can load this too. */
import type { Role } from './roles.ts';

/** Where a job can be done from, seen from India. Jobs that fit none of these are never stored. */
export const SCOPES = ['india', 'remote-india', 'remote-apac', 'remote-worldwide'] as const;
export type Scope = (typeof SCOPES)[number];

export const WORK_MODES = ['onsite', 'hybrid', 'remote'] as const;
export type WorkMode = (typeof WORK_MODES)[number];

export const LEVELS = ['intern', 'fresher', 'mid', 'senior', 'lead'] as const;
export type Level = (typeof LEVELS)[number];

export const EMPLOYMENT_TYPES = ['full-time', 'part-time', 'contract', 'internship', 'temporary'] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const CATEGORIES = [
  'engineering',
  'data',
  'product',
  'design',
  'marketing',
  'sales',
  'support',
  'finance',
  'people',
  'operations',
  'legal',
  'other',
] as const;
export type Category = (typeof CATEGORIES)[number];

export const SALARY_PERIODS = ['year', 'month', 'hour'] as const;
export type SalaryPeriod = (typeof SALARY_PERIODS)[number];

export interface Salary {
  min: number | null;
  max: number | null;
  /** Three letters, such as INR. */
  currency: string;
  period: SalaryPeriod;
}

/** Short, attributed extracts. The full text stays with the employer. */
export interface Highlights {
  summary: string | null;
  duties: string[];
  requirements: string[];
}

/**
 * Job boards that ask to be named beside every job of theirs, wherever it is
 * shown, and that do not allow counts of their jobs to be published.
 */
export const CREDITED = {
  adzuna: { name: 'Adzuna', homepage: 'https://www.adzuna.in' },
} as const;
export type Credit = keyof typeof CREDITED;

export const creditFor = (source: string): Credit | null =>
  Object.hasOwn(CREDITED, source) ? (source as Credit) : null;

/** The facts a list shows and a search looks at. Holds none of the posting's own wording but its title. */
export interface JobCard {
  id: string;
  title: string;
  company: { name: string; slug: string };
  scope: Scope;
  workMode: WorkMode;
  /** Slugs from the city gazetteer. */
  cities: string[];
  role: Role;
  level: Level | null;
  minYears: number | null;
  maxYears: number | null;
  employmentType: EmploymentType | null;
  salary: Salary | null;
  skills: string[];
  /** When it was listed, in milliseconds since 1970. Lists are sorted by this. */
  listedAt: number;
  /** False when the source gives no date and `listedAt` is when Khidki first saw the job. */
  dateIsStated: boolean;
  /** Set when the job must be shown with a credit and left out of counts. */
  credit: Credit | null;
  /** True when the employer's own hiring system listed it at the last read or shortly before. */
  verified: boolean;
}

/** Everything the page of one job shows. */
export interface ListedJob extends JobCard {
  source: string;
  url: string;
  applyUrl: string;
  highlights: Highlights;
  lastSeenAt: string;
  /** Where a browser can ask whether it is still open, for systems that allow it. */
  liveCheck: { url: string; find?: string } | null;
}
