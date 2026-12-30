import type { JobCard } from '@khidki/core/browser';
import { useEffect, useState } from 'preact/hooks';
import { loadIndex } from '@/features/search/load-index';
import { to, within } from '@/lib/links';
import { JobList } from './job-list';
import { jobPath, jobSlugIn } from '@khidki/search';

const SHOWN = 6;

/**
 * What to show at an address that leads nowhere. Mostly that is a job that has
 * closed, or one whose title the employer changed, and its address with it.
 */
export function LostPage() {
  const [wasJob, setWasJob] = useState(false);
  const [similar, setSimilar] = useState<JobCard[]>([]);

  useEffect(() => {
    const path = within(location.pathname);
    const asked = jobSlugIn(path);
    if (!asked) return;
    setWasJob(true);
    loadIndex().then(
      (index) => {
        const job = index.find(asked.id);
        if (job && jobPath(job) !== path) location.replace(to(jobPath(job)));
        else setSimilar(index.nearestTo(asked.slug.replace(asked.id, ''), SHOWN));
      },
      () => undefined,
    );
  }, []);

  return (
    <>
      <div class="mt-10 mb-12 max-w-2xl sm:mt-16">
        <h1 class="text-[clamp(2.2rem,6vw,3.4rem)] leading-[1.02] font-[560] tracking-[-0.03em]">
          {wasJob ? 'This job is no longer listed.' : 'This window faces a wall.'}
        </h1>
        <p class="mt-5 text-[1.13rem] leading-relaxed text-soft">
          {wasJob
            ? 'The employer took it down, it grew too old to show, or it was removed on request. '
            : 'Nothing lives at this address. '}
          <a href={to('/')} class="text-ink underline decoration-1 underline-offset-4">
            See what is open now
          </a>
          .
        </p>
      </div>
      {similar.length > 0 && (
        <section aria-labelledby="similar">
          <h2 id="similar" class="pb-4 text-xl font-[560]">
            Like the one you wanted
          </h2>
          <JobList jobs={similar} now={new Date()} />
        </section>
      )}
    </>
  );
}
