import type { JobCard } from '@khidki/core/browser';
import { SaveJob } from '@/features/saved/save-job';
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
import { to } from '@/lib/links';
import { jobPath } from './job-path';

/** Two short facts about a job. The cell stays when both are missing, to keep the columns in line. */
function Facts({ facts }: { facts: (string | null)[] }) {
  return (
    <div class="job-facts">
      {facts
        .filter((fact) => fact !== null)
        .map((fact) => (
          <div key={fact}>{fact}</div>
        ))}
    </div>
  );
}

function JobRow({ job, now, showCompany }: { job: JobCard; now: Date; showCompany: boolean }) {
  const path = jobPath(job);
  const place = formatPlace(job);
  const found = job.dateIsStated ? 'Posted' : 'Found';
  return (
    <li class="job">
      <div>
        <h3>
          <a href={to(path)}>{job.title}</a>
        </h3>
        {showCompany && <p class="job-company">{job.company.name}</p>}
      </div>
      <Facts facts={[place, job.workMode === 'onsite' ? null : MODE_LABELS[job.workMode]]} />
      <Facts facts={[formatExperience(job), job.salary && formatSalary(job.salary)]} />
      <time
        class="job-age"
        datetime={new Date(job.listedAt).toISOString()}
        title={`${found} ${formatAgo(job.listedAt, now)}`}
        data-age={found.toLowerCase()}
        data-new={isNew(job.listedAt, now) || undefined}
      >
        {formatAge(job.listedAt, now)}
      </time>
      <SaveJob job={{ id: job.id, path, title: job.title, company: job.company.name, place }} />
    </li>
  );
}

interface JobListProps {
  jobs: readonly JobCard[];
  now: Date;
  showCompany?: boolean;
}

export function JobList({ jobs, now, showCompany = true }: JobListProps) {
  return (
    <ul class="jobs">
      {jobs.map((job) => (
        <JobRow key={job.id} job={job} now={now} showCompany={showCompany} />
      ))}
    </ul>
  );
}

/**
 * The same list under "Today", "Yesterday" and so on, for jobs in date order.
 * Only for use in the browser: on a page built hours ago, "Today" may be over.
 */
export function JobListByDay({ jobs, now }: { jobs: readonly JobCard[]; now: Date }) {
  const days = new Map<string, JobCard[]>();
  for (const job of jobs) {
    const day = dayGroup(job.listedAt, now);
    days.set(day, [...(days.get(day) ?? []), job]);
  }
  return (
    <div class="space-y-12">
      {[...days].map(([day, listed]) => (
        <section key={day} aria-label={day}>
          <h2 class="pb-3 text-[0.94rem] text-faint">{day}</h2>
          <JobList jobs={listed} now={now} />
        </section>
      ))}
    </div>
  );
}
