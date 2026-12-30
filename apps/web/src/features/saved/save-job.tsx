import type { HTMLAttributes } from 'preact';
import { BookmarkIcon } from '@/components/icons';
import type { JobToSave } from './store';

/** The attributes a script reads to know which job a button is about. */
export const aboutJob = (job: JobToSave) => ({
  'data-id': job.id,
  'data-path': job.path,
  'data-title': job.title,
  'data-company': job.company,
  'data-place': job.place,
});

declare module 'preact' {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- the way Preact lets new elements be named
  namespace JSX {
    interface IntrinsicElements {
      'save-job': HTMLAttributes<HTMLElement>;
    }
  }
}

/** A bookmark. `browser/saving.ts` brings it to life, in fixed pages and in search results alike. */
export function SaveJob({ job }: { job: JobToSave }) {
  return (
    <save-job {...aboutJob(job)}>
      <button type="button" aria-pressed="false" aria-label={`Save ${job.title} at ${job.company}`}>
        <BookmarkIcon />
      </button>
    </save-job>
  );
}
