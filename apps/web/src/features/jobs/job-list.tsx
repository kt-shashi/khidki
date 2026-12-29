import type { JobSummary } from '@khidki/db';
import type { Route } from 'next';
import Link from 'next/link';
import { SaveButton } from '@/features/saved/save-button';
import {
  MODE_LABELS,
  dayGroup,
  formatAge,
  formatAgo,
  formatExperience,
  formatPlace,
  formatSalary,
  isNew,
} from '@/lib/format';
import { jobHref } from './job-href';

/** Two short facts, one above the other. On small screens they run on in one line. */
function Facts({ first, second }: { first: string | null; second: string | null }) {
  if (!first && !second) return <div className="max-sm:hidden" />;
  return (
    <div className="min-w-0 text-[0.94rem] max-sm:col-start-1 max-sm:flex max-sm:gap-1.5 max-sm:text-soft">
      {first && <div className="truncate">{first}</div>}
      {first && second && (
        <span aria-hidden="true" className="sm:hidden">
          ·
        </span>
      )}
      {second && <div className="truncate text-soft">{second}</div>}
    </div>
  );
}

function JobRow({ job, now, showCompany }: { job: JobSummary; now: Date; showCompany: boolean }) {
  const href = jobHref(job);
  const place = formatPlace(job);
  return (
    <li className="relative grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-5 border-t border-line py-4 before:absolute before:-inset-x-3 before:inset-y-0 before:-z-10 before:rounded-lg before:bg-hover before:opacity-0 before:transition-opacity hover:before:opacity-100 sm:grid-cols-[minmax(0,1fr)_11.5rem_8.5rem_4rem_1.25rem]">
      <div className="min-w-0">
        <h3 className="text-[1.06rem] leading-snug font-[560] tracking-[-0.008em]">
          {/* The link covers the row, so the whole of it can be clicked. */}
          <Link href={href as Route} className="after:absolute after:inset-0">
            {job.title}
          </Link>
        </h3>
        {showCompany && <p className="mt-0.5 truncate text-[0.94rem] text-soft">{job.company.name}</p>}
      </div>
      <Facts first={place} second={job.workMode === 'onsite' ? null : MODE_LABELS[job.workMode]} />
      <Facts first={formatExperience(job)} second={job.salary && formatSalary(job.salary)} />
      <div className="flex items-center justify-end gap-2 text-[0.9rem] whitespace-nowrap text-faint max-sm:col-start-2 max-sm:row-start-1 max-sm:pt-0.5">
        {isNew(job.listedAt, now) && <span title="New today" className="size-1.5 rounded-full bg-light" />}
        <time
          dateTime={job.listedAt}
          title={`${job.dateIsStated ? 'Posted' : 'Found'} ${formatAgo(job.listedAt, now)}`}
        >
          {formatAge(job.listedAt, now)}
        </time>
      </div>
      <div className="relative max-sm:col-start-2 max-sm:row-start-2 max-sm:justify-self-end">
        <SaveButton job={{ id: job.id, href, title: job.title, company: job.company.name, place }} />
      </div>
    </li>
  );
}

function List({ jobs, now, showCompany }: { jobs: JobSummary[]; now: Date; showCompany: boolean }) {
  return (
    <ul className="border-b border-line">
      {jobs.map((job) => (
        <JobRow key={job.id} job={job} now={now} showCompany={showCompany} />
      ))}
    </ul>
  );
}

interface JobListProps {
  jobs: JobSummary[];
  now: Date;
  /** Split the list under "Today", "Yesterday" and so on. Only makes sense in date order. */
  byDay?: boolean;
  showCompany?: boolean;
}

export function JobList({ jobs, now, byDay = false, showCompany = true }: JobListProps) {
  if (!byDay) return <List jobs={jobs} now={now} showCompany={showCompany} />;
  const days = Map.groupBy(jobs, (job) => dayGroup(job.listedAt, now));
  return (
    <div className="space-y-12">
      {[...days].map(([day, listed]) => (
        <section key={day} aria-label={day}>
          <h2 className="pb-3 text-[0.94rem] text-faint">{day}</h2>
          <List jobs={listed} now={now} showCompany={showCompany} />
        </section>
      ))}
    </div>
  );
}
