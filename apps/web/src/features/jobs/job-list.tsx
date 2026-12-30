import { groupOf, roleName, type JobCard } from '@khidki/core/browser';
import { SaveJob } from '@/features/saved/save-job';
import {
  MODE_LABELS,
  dayGroup,
  formatAge,
  formatAgo,
  formatExperience,
  formatPlace,
  formatSalary,
  initialOf,
  isNew,
} from '@/lib/format';
import { to } from '@/lib/links';
import { CreditLink } from './credit';
import { jobPath } from '@khidki/search';

interface Fact {
  text: string;
  /** Its colour, by a name from hues.css. */
  hue?: string;
}

/** Two short facts about a job. The cell stays when both are missing, to keep the columns in line. */
function Facts({ facts }: { facts: (Fact | null)[] }) {
  return (
    <div class="job-facts">
      {facts
        .filter((fact) => fact !== null)
        .map(({ text, hue }) => (
          <div key={text} data-hue={hue}>
            {text}
          </div>
        ))}
    </div>
  );
}

function JobRow({ job, now, showCompany }: { job: JobCard; now: Date; showCompany: boolean }) {
  const path = jobPath(job);
  const place = formatPlace(job);
  const found = job.dateIsStated ? 'Posted' : 'Found';
  const experience = formatExperience(job);
  return (
    <li class="job">
      <span class="tile" data-hue={groupOf(job.role)} aria-hidden="true">
        {initialOf(job.company.name)}
      </span>
      <div>
        <h3>
          <a href={to(path)}>{job.title}</a>
        </h3>
        <p class="job-company">{showCompany ? job.company.name : roleName(job.role)}</p>
        {!job.verified && <span class="unverified">Unverified</span>}
        {job.credit && <CreditLink to={job.credit} />}
      </div>
      <Facts
        facts={[
          { text: place },
          job.workMode === 'onsite' ? null : { text: MODE_LABELS[job.workMode], hue: job.workMode },
        ]}
      />
      <Facts
        facts={[
          experience === null ? null : { text: experience },
          job.salary && { text: formatSalary(job.salary), hue: 'pay' },
        ]}
      />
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
  /** Off on a company's own page, where rows name the kind of work instead. */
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
