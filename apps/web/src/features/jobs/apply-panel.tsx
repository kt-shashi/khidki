'use client';

import { ArrowOutIcon, BookmarkIcon, CheckIcon } from '@/components/icons';
import type { JobToSave } from '@/features/saved/store';
import { useSaved } from '@/features/saved/use-saved';

interface ApplyPanelProps {
  job: JobToSave;
  applyUrl: string;
  /** Where the button leads, such as "jobs.lever.co". */
  host: string;
}

const QUIET = 'flex h-12 items-center gap-2 rounded-[11px] border px-5 transition-colors';

/** Apply on the source's own page, and keep a private note of having done so. */
export function ApplyPanel({ job, applyUrl, host }: ApplyPanelProps) {
  const { jobs, toggle, markApplied } = useSaved();
  const saved = jobs.find(({ id }) => id === job.id);
  const applied = Boolean(saved?.appliedAt);
  return (
    <div>
      <div className="flex flex-wrap gap-2.5">
        {/* No "nofollow": the job boards ask for an ordinary link in return for their data. */}
        <a
          href={applyUrl}
          target="_blank"
          rel="noopener"
          className="flex h-12 items-center gap-2 rounded-[11px] bg-ink pr-5 pl-6 text-[1.06rem] font-[560] text-wall transition-opacity hover:opacity-85"
        >
          Apply
          <ArrowOutIcon className="size-[1.1rem]" />
        </a>
        <button
          type="button"
          aria-pressed={Boolean(saved)}
          onClick={() => toggle(job)}
          className={`${QUIET} border-line bg-field hover:border-faint`}
        >
          <BookmarkIcon filled={Boolean(saved)} className="size-[1.1rem]" />
          {saved ? 'Saved' : 'Save'}
        </button>
        <button
          type="button"
          aria-pressed={applied}
          onClick={() => markApplied(job, !applied)}
          className={`${QUIET} ${applied ? 'border-transparent bg-[color-mix(in_srgb,var(--beam)_28%,transparent)]' : 'border-transparent text-soft hover:text-ink'}`}
        >
          <CheckIcon className="size-[1.1rem]" />
          {applied ? 'You applied' : 'Mark as applied'}
        </button>
      </div>
      <p className="mt-3 text-[0.9rem] text-faint">Opens {host} in a new tab.</p>
    </div>
  );
}
