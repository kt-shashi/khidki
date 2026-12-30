import { z } from 'zod';
import {
  SALARY_PERIODS,
  WORK_MODES,
  type Category,
  type EmploymentType,
  type Highlights,
  type Level,
  type Salary,
  type Scope,
  type WorkMode,
} from './vocabulary.ts';

export const salarySchema = z.object({
  min: z.number().positive().nullable(),
  max: z.number().positive().nullable(),
  currency: z.string().length(3),
  period: z.enum(SALARY_PERIODS),
}) satisfies z.ZodType<Salary>;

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
