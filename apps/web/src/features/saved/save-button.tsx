'use client';

import { BookmarkIcon } from '@/components/icons';
import type { JobToSave } from './store';
import { useSaved } from './use-saved';

/** The small bookmark on each row of a list. */
export function SaveButton({ job }: { job: JobToSave }) {
  const { jobs, toggle } = useSaved();
  const saved = jobs.some(({ id }) => id === job.id);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`Save ${job.title} at ${job.company}`}
      onClick={() => toggle(job)}
      className={`-m-2 p-2 transition-colors ${saved ? 'text-ink' : 'text-faint hover:text-ink'}`}
    >
      <BookmarkIcon filled={saved} className="size-5" />
    </button>
  );
}
