import type { JobIndex } from '@khidki/search';
import { useEffect, useState } from 'preact/hooks';
import { savedJobs } from '@/browser/saved-jobs';
import { CheckIcon } from '@/components/icons';
import { loadIndex } from '@/features/search/load-index';
import { formatAgo } from '@/lib/format';
import { to } from '@/lib/links';
import type { SavedJob } from './store';

export function SavedList() {
  const [jobs, setJobs] = useState(savedJobs.all);
  const [index, setIndex] = useState<JobIndex | null>(null);

  useEffect(() => savedJobs.watch(() => setJobs(savedJobs.all())), []);

  // Closed jobs lose their page, so look up which are still listed. Without an answer, assume all are.
  const any = jobs.length > 0;
  useEffect(() => {
    if (any) loadIndex().then(setIndex, () => undefined);
  }, [any]);

  if (!any) {
    return (
      <p class="border-t border-line pt-8 text-soft">
        Nothing saved yet. Use the bookmark beside a job to keep it here.
      </p>
    );
  }
  const groups: [string, SavedJob[]][] = [
    ['To apply', jobs.filter((job) => !job.appliedAt)],
    ['Applied', jobs.filter((job) => job.appliedAt)],
  ];
  return (
    <div class="space-y-12">
      {groups
        .filter(([, listed]) => listed.length > 0)
        .map(([title, listed]) => (
          <section key={title} aria-label={title}>
            <h2 class="pb-3 text-[0.94rem] text-faint">{title}</h2>
            <ul class="border-b border-line">
              {listed.map((job) => (
                <SavedRow key={job.id} job={job} closed={index !== null && !index.find(job.id)} />
              ))}
            </ul>
          </section>
        ))}
    </div>
  );
}

function SavedRow({ job, closed }: { job: SavedJob; closed: boolean }) {
  const now = new Date();
  return (
    <li class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line py-4">
      <div class="min-w-0 flex-1 basis-72">
        <h3 class="text-[1.06rem] leading-snug font-[560] tracking-[-0.008em]">
          {closed ? (
            <span class="text-soft">{job.title}</span>
          ) : (
            <a
              href={to(job.path as `/${string}`)}
              class="underline decoration-transparent underline-offset-4 transition-colors hover:decoration-faint"
            >
              {job.title}
            </a>
          )}
        </h3>
        <p class="mt-0.5 text-[0.94rem] text-soft">
          {job.company} · {job.place} ·{' '}
          {job.appliedAt
            ? `applied ${formatAgo(job.appliedAt, now)}`
            : `saved ${formatAgo(job.savedAt, now)}`}
          {closed && ' · no longer listed'}
        </p>
      </div>
      <div class="flex items-center gap-5 text-[0.94rem] text-soft">
        <button
          type="button"
          aria-pressed={Boolean(job.appliedAt)}
          onClick={() => savedJobs.markApplied(job, !job.appliedAt)}
          class="flex items-center gap-1.5 py-1 transition-colors hover:text-ink"
        >
          <CheckIcon class="size-4" />
          {job.appliedAt ? 'Not applied after all' : 'I applied'}
        </button>
        <button
          type="button"
          onClick={() => savedJobs.toggle(job)}
          class="py-1 transition-colors hover:text-ink"
        >
          Remove
        </button>
      </div>
    </li>
  );
}
