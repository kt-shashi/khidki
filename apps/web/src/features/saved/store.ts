/**
 * Saved jobs live in the visitor's browser and are never sent anywhere.
 * Enough is kept to show the list even after a job has closed.
 */
export interface SavedJob {
  id: string;
  /** The job's address inside the site. */
  path: string;
  title: string;
  company: string;
  place: string;
  savedAt: string;
  appliedAt: string | null;
}

export type JobToSave = Omit<SavedJob, 'savedAt' | 'appliedAt'>;

export const STORAGE_KEY = 'khidki.saved';

/** Storage can hold anything, so each entry is checked before it becomes a link on a page. */
function isSavedJob(value: unknown): value is SavedJob {
  if (typeof value !== 'object' || value === null) return false;
  const job = value as Record<string, unknown>;
  const texts = ['id', 'path', 'title', 'company', 'place', 'savedAt'];
  return (
    texts.every((key) => typeof job[key] === 'string') &&
    /^\/jobs\/[a-z0-9-]+\/$/.test(String(job['path'])) &&
    (job['appliedAt'] === null || typeof job['appliedAt'] === 'string')
  );
}

/** Read stored text, skipping anything that is not a saved job. */
export function parseSaved(text: string | null): SavedJob[] {
  if (!text) return [];
  try {
    const list: unknown = JSON.parse(text);
    return Array.isArray(list) ? list.filter(isSavedJob) : [];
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
