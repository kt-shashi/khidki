'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { CheckIcon } from '@/components/icons';
import { formatAgo } from '@/lib/format';
import type { SavedJob } from './store';
import { useSaved } from './use-saved';

const noSubscription = () => () => undefined;

export function SavedList() {
  const { jobs, toggle, markApplied } = useSaved();
  // The server cannot see what is saved. Say nothing until the browser has looked.
  const ready = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
  if (!ready) return null;

  if (jobs.length === 0) {
    return (
      <p className="border-t border-line pt-8 text-soft">
        Nothing saved yet. Use the bookmark beside a job to keep it here.
      </p>
    );
  }
  const groups: [string, SavedJob[]][] = [
    ['To apply', jobs.filter((job) => !job.appliedAt)],
    ['Applied', jobs.filter((job) => job.appliedAt)],
  ];
  return (
    <div className="space-y-12">
      {groups
        .filter(([, listed]) => listed.length > 0)
        .map(([title, listed]) => (
          <section key={title} aria-label={title}>
            <h2 className="pb-3 text-[0.94rem] text-faint">{title}</h2>
            <ul className="border-b border-line">
              {listed.map((job) => (
                <SavedRow
                  key={job.id}
                  job={job}
                  onRemove={() => toggle(job)}
                  onApplied={(applied) => markApplied(job, applied)}
                />
              ))}
            </ul>
          </section>
        ))}
    </div>
  );
}

interface SavedRowProps {
  job: SavedJob;
  onRemove: () => void;
  onApplied: (applied: boolean) => void;
}

function SavedRow({ job, onRemove, onApplied }: SavedRowProps) {
  const now = new Date();
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line py-4">
      <div className="min-w-0 flex-1 basis-72">
        <h3 className="text-[1.06rem] leading-snug font-[560] tracking-[-0.008em]">
          <Link
            href={job.href as Route}
            className="underline decoration-transparent underline-offset-4 transition-colors hover:decoration-faint"
          >
            {job.title}
          </Link>
        </h3>
        <p className="mt-0.5 text-[0.94rem] text-soft">
          {job.company} · {job.place} ·{' '}
          {job.appliedAt
            ? `applied ${formatAgo(job.appliedAt, now)}`
            : `saved ${formatAgo(job.savedAt, now)}`}
        </p>
      </div>
      <div className="flex items-center gap-5 text-[0.94rem] text-soft">
        <button
          type="button"
          aria-pressed={Boolean(job.appliedAt)}
          onClick={() => onApplied(!job.appliedAt)}
          className="flex items-center gap-1.5 py-1 transition-colors hover:text-ink"
        >
          <CheckIcon className="size-4" />
          {job.appliedAt ? 'Not applied after all' : 'I applied'}
        </button>
        <button type="button" onClick={onRemove} className="py-1 transition-colors hover:text-ink">
          Remove
        </button>
      </div>
    </li>
  );
}
