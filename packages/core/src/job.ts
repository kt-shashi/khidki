import { z } from 'zod';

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

export const salarySchema = z.object({
  min: z.number().positive().nullable(),
  max: z.number().positive().nullable(),
  currency: z.string().length(3),
  period: z.enum(SALARY_PERIODS),
});
export type Salary = z.infer<typeof salarySchema>;

/**
 * What a connector hands over: the source's own words, barely touched.
 * Every judgement about the job is made later, in `normalizeJob`, so that all
 * sources are held to the same rules.
 */
export const rawJobSchema = z.object({
  externalId: z.string().min(1),
  title: z.string().trim().min(2).max(300),
  company: z.string().trim().min(1).max(200),
  url: z.url({ protocol: /^https?$/ }),
  applyUrl: z.url({ protocol: /^https?$/ }).nullish(),
  /** One entry per place, with a country when the source states it separately. */
  locations: z.array(z.object({ text: z.string(), country: z.string().nullish() })).default([]),
  /** Where a remote candidate may live, when the source says so in its own field. */
  remoteRegions: z.array(z.string()).default([]),
  workMode: z.enum(WORK_MODES).nullish(),
  department: z.string().nullish(),
  employmentType: z.string().nullish(),
  salary: salarySchema.nullish(),
  descriptionHtml: z.string().default(''),
  postedAt: z.iso.datetime({ offset: true }).nullish(),
  /** When the listing must come down, if the source says. */
  expiresAt: z.iso.datetime({ offset: true }).nullish(),
});
export type RawJob = z.input<typeof rawJobSchema>;

/** Short, attributed extracts. The full text stays with the employer. */
export interface Highlights {
  summary: string | null;
  duties: string[];
  requirements: string[];
}

/** A job that passed every rule and is ready to be stored. */
export interface Job {
  id: string;
  source: string;
  board: string;
  externalId: string;
  title: string;
  company: string;
  url: string;
  applyUrl: string;
  scope: Scope;
  workMode: WorkMode;
  /** Slugs from the city gazetteer. */
  cities: string[];
  category: Category;
  level: Level | null;
  minYears: number | null;
  maxYears: number | null;
  employmentType: EmploymentType | null;
  salary: Salary | null;
  skills: string[];
  highlights: Highlights;
  /** ISO timestamp in UTC, or null when the source gives no date. */
  postedAt: string | null;
  expiresAt: string | null;
  /** Equal for postings of the same role, wherever they were found. */
  fingerprint: string;
}
