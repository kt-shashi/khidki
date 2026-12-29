import { findSource } from '@khidki/core';
import type { JobDetail } from '@khidki/db';
import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { cache, type ReactNode } from 'react';
import { WindowLight } from '@/components/window-light';
import { ApplyPanel } from '@/features/jobs/apply-panel';
import { jobHref, jobIdFrom } from '@/features/jobs/job-href';
import { JobList } from '@/features/jobs/job-list';
import { data } from '@/lib/database';
import { MODE_LABELS, formatAgo, formatExperience, formatPlace, formatSalary } from '@/lib/format';

const SIMILAR_JOBS = 6;
/** Past this age a listing is more likely to be stale, and visitors should know. */
const OLD_AFTER_DAYS = 90;

const findJob = cache((slug: string): JobDetail | null => {
  const id = jobIdFrom(slug);
  return id ? data().search.find(id) : null;
});

function factsOf(job: JobDetail): string[] {
  const place = formatPlace(job);
  return [
    job.workMode === 'remote' ? `Remote, ${place === 'Anywhere' ? 'anywhere' : place}` : place,
    job.workMode === 'hybrid' ? MODE_LABELS.hybrid : null,
    formatExperience(job),
    job.salary && formatSalary(job.salary),
    job.employmentType && job.employmentType !== 'internship' && job.employmentType !== 'full-time'
      ? job.employmentType.replace(/^./, (letter) => letter.toUpperCase())
      : null,
  ].filter((fact) => fact !== null);
}

export async function generateMetadata({ params }: PageProps<'/jobs/[slug]'>): Promise<Metadata> {
  const job = findJob((await params).slug);
  if (!job) return {};
  // Job boards share their listings for visitors, and ask that they not be passed on to search engines.
  const listed = job.closedAt === null && findSource(job.source)?.kind === 'employer';
  return {
    title: `${job.title} at ${job.company.name}`,
    description: `${factsOf(job).join(' · ')}. ${job.highlights.summary ?? ''}`.trim().slice(0, 200),
    alternates: { canonical: jobHref(job) },
    robots: { index: listed, follow: true },
  };
}

export default async function JobPage({ params }: PageProps<'/jobs/[slug]'>) {
  const { slug } = await params;
  const job = findJob(slug);
  if (!job) notFound();
  const href = jobHref(job);
  if (href !== `/jobs/${slug}`) permanentRedirect(href as Route);

  const now = new Date();
  const similar = data().search.similarTo(job, SIMILAR_JOBS);
  const closed = job.closedAt !== null;
  const place = formatPlace(job);

  return (
    <>
      <WindowLight now={now} faint />
      <article className="mt-10 max-w-3xl sm:mt-16">
        <Link
          href={`/companies/${job.company.slug}` as Route}
          className="text-[1.06rem] text-soft transition-colors hover:text-ink"
        >
          {job.company.name}
        </Link>
        <h1 className="mt-2 text-[clamp(1.9rem,5vw,2.9rem)] leading-[1.06] font-[560] tracking-[-0.025em] [overflow-wrap:anywhere]">
          {job.title}
        </h1>
        <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-[1.06rem]">
          {factsOf(job).map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
        <Dates job={job} now={now} />

        <div className="mt-8">
          {closed ? (
            <p className="max-w-xl rounded-[14px] border border-line bg-field px-5 py-4">
              This job closed {formatAgo(job.closedAt ?? '', now)}. There are similar ones below.
            </p>
          ) : (
            <ApplyPanel
              job={{ id: job.id, href, title: job.title, company: job.company.name, place }}
              applyUrl={job.applyUrl}
              host={new URL(job.applyUrl).host.replace(/^www\./, '')}
            />
          )}
        </div>

        <Extract job={job} />
      </article>

      {similar.length > 0 && (
        <section className="mt-24" aria-labelledby="similar">
          <h2 id="similar" className="pb-4 text-xl font-[560]">
            Similar jobs elsewhere
          </h2>
          <JobList jobs={similar} now={now} />
        </section>
      )}
    </>
  );
}

function Dates({ job, now }: { job: JobDetail; now: Date }) {
  const age = (now.getTime() - Date.parse(job.listedAt)) / 86_400_000;
  return (
    <>
      <p className="mt-3 text-[0.94rem] text-faint">
        {job.dateIsStated ? 'Posted' : 'Found'} {formatAgo(job.listedAt, now)}, last seen open{' '}
        {formatAgo(job.lastSeenAt, now)}
      </p>
      {age > OLD_AFTER_DAYS && !job.closedAt && (
        <p className="mt-3 max-w-xl text-[0.94rem] text-soft">
          This has been open for a long time. Some old listings are never filled, so it is worth asking the
          employer whether they are still hiring.
        </p>
      )}
    </>
  );
}

function Points({ title, points }: { title: string; points: string[] }) {
  if (points.length === 0) return null;
  return (
    <section>
      <h2 className="text-xl font-[560]">{title}</h2>
      <ul className="mt-3 space-y-2.5">
        {points.map((point) => (
          <li
            key={point}
            className="relative pl-5 leading-relaxed before:absolute before:top-[0.68em] before:left-0 before:size-1.5 before:rounded-[2px] before:bg-light"
          >
            {point}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Short extracts from the posting, always followed by a link to the whole of it. */
function Extract({ job }: { job: JobDetail }) {
  const { summary, duties, requirements } = job.highlights;
  const source = findSource(job.source);
  const link = (text: ReactNode) => (
    <a
      href={job.url}
      target="_blank"
      rel="noopener"
      className="text-ink underline decoration-1 underline-offset-4"
    >
      {text}
    </a>
  );
  return (
    <div className="mt-14 space-y-10">
      {summary && <p className="max-w-2xl text-[1.13rem] leading-relaxed">{summary}</p>}
      <Points title="What you’d do" points={duties} />
      <Points title="What they ask for" points={requirements} />
      {job.skills.length > 0 && (
        <section>
          <h2 className="text-xl font-[560]">Skills mentioned</h2>
          <p className="mt-3 leading-relaxed text-soft">{job.skills.join(', ')}</p>
        </section>
      )}
      <p className="border-t border-line pt-6 leading-relaxed text-soft">
        {summary || duties.length > 0 || requirements.length > 0 ? 'These are short extracts. ' : ''}
        {source?.kind === 'job-board' ? (
          <>Read the full posting on {link(source.name)}, which shared this job. </>
        ) : (
          <>
            Read {link('the full posting')}, published by {job.company.name}
            {source && ` through ${source.name}`}.{' '}
          </>
        )}
        Something wrong here?{' '}
        <Link
          href={`/removal?job=${job.id}` as Route}
          className="underline decoration-1 underline-offset-4 hover:text-ink"
        >
          Report it
        </Link>
        .
      </p>
    </div>
  );
}
