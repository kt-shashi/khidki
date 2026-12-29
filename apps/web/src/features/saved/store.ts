import { z } from 'zod';

/**
 * Saved jobs live in the visitor's browser and are never sent anywhere.
 * Enough is kept to show the list even after a job has closed.
 */
const savedJobSchema = z.object({
  id: z.string(),
  href: z.string().startsWith('/jobs/'),
  title: z.string(),
  company: z.string(),
  place: z.string(),
  savedAt: z.string(),
  appliedAt: z.string().nullable(),
});

export type SavedJob = z.infer<typeof savedJobSchema>;
export type JobToSave = Omit<SavedJob, 'savedAt' | 'appliedAt'>;

export const STORAGE_KEY = 'khidki.saved';

/** Read stored text, skipping anything that is not a saved job. */
export function parseSaved(text: string | null): SavedJob[] {
  if (!text) return [];
  try {
    const list = z.array(z.unknown()).parse(JSON.parse(text));
    return list.flatMap((item) => {
      const job = savedJobSchema.safeParse(item);
      return job.success ? [job.data] : [];
    });
  } catch {
    return [];
  }
}

export function toggleSaved(jobs: SavedJob[], job: JobToSave, now: Date): SavedJob[] {
  return jobs.some(({ id }) => id === job.id)
    ? jobs.filter(({ id }) => id !== job.id)
    : [{ ...job, savedAt: now.toISOString(), appliedAt: null }, ...jobs];
}

/** Marking a job as applied also saves it, so there is always a record of it. */
export function setApplied(jobs: SavedJob[], job: JobToSave, applied: boolean, now: Date): SavedJob[] {
  const appliedAt = applied ? now.toISOString() : null;
  const known = jobs.some(({ id }) => id === job.id) ? jobs : toggleSaved(jobs, job, now);
  return known.map((saved) => (saved.id === job.id ? { ...saved, appliedAt } : saved));
}
