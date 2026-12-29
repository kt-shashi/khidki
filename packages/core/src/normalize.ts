import { readCategory } from './extract/category.ts';
import { readEmploymentType } from './extract/employment.ts';
import { readExperience, readLevel } from './extract/experience.ts';
import { DEFAULT_LIMITS, readHighlights, type ExcerptLimits } from './extract/highlights.ts';
import { isPlausibleSalary, readRupeeSalary } from './extract/salary.ts';
import { readSkills } from './extract/skills.ts';
import { jobFingerprint, jobId } from './identity.ts';
import { rawJobSchema, type Job, type RawJob } from './job.ts';
import { placeJob } from './location/place.ts';
import { cleanCompany } from './text/company.ts';
import { blocksToText, htmlToBlocks } from './text/html.ts';
import { cleanTitle } from './text/title.ts';
import { isRealOpening } from './vacancy.ts';

export interface NormalizeContext {
  source: string;
  board: string;
  /** The employer hires in India by default, so a bare "Remote" means remote in India. */
  indianEmployer?: boolean;
  excerpt?: ExcerptLimits;
}

export type NormalizeResult =
  { ok: true; job: Job } | { ok: false; reason: 'invalid' | 'no-vacancy' | 'outside-india'; detail?: string };

const toUtc = (date: string | null | undefined) => (date ? new Date(date).toISOString() : null);

/** Turn a source's posting into a listing, or say why it cannot be one. */
export function normalizeJob(input: RawJob, context: NormalizeContext): NormalizeResult {
  const parsed = rawJobSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, reason: 'invalid', detail: parsed.error.issues[0]?.message ?? 'unknown' };
  }
  const raw = parsed.data;
  const title = cleanTitle(raw.title);
  const company = cleanCompany(raw.company);
  if (!isRealOpening(title)) return { ok: false, reason: 'no-vacancy' };

  const blocks = htmlToBlocks(raw.descriptionHtml);
  const description = blocksToText(blocks);

  const placement = placeJob({
    title,
    locations: raw.locations,
    remoteRegions: raw.remoteRegions,
    workMode: raw.workMode,
    description,
    indianEmployer: context.indianEmployer ?? false,
  });
  if (!placement) return { ok: false, reason: 'outside-india' };

  const employmentType = readEmploymentType(raw.employmentType, title);
  const experience = readExperience(description, title);
  const statedSalary = raw.salary && isPlausibleSalary(raw.salary) ? raw.salary : null;

  return {
    ok: true,
    job: {
      id: jobId(context.source, context.board, raw.externalId),
      source: context.source,
      board: context.board,
      externalId: raw.externalId,
      title,
      company,
      url: raw.url,
      applyUrl: raw.applyUrl ?? raw.url,
      ...placement,
      category: readCategory(title, raw.department),
      level: readLevel(title, employmentType, experience),
      ...experience,
      employmentType,
      salary: statedSalary ?? readRupeeSalary(description),
      skills: readSkills(title, description),
      highlights: readHighlights(blocks, company, context.excerpt ?? DEFAULT_LIMITS),
      postedAt: toUtc(raw.postedAt),
      expiresAt: toUtc(raw.expiresAt),
      fingerprint: jobFingerprint({ company, title, ...placement }),
    },
  };
}
