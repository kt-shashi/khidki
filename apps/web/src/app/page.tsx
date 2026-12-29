import { CATEGORIES, LEVELS, WORK_MODES, marketName } from '@khidki/core';
import type { JobFilters } from '@khidki/db';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { WindowLight } from '@/components/window-light';
import { JobList } from '@/features/jobs/job-list';
import { describeSearch } from '@/features/search/describe';
import { Elsewhere } from '@/features/search/elsewhere';
import {
  PAGE_SIZE,
  PARAMS,
  WITHIN_DAYS,
  isFiltered,
  parseSearch,
  searchHref,
} from '@/features/search/filters';
import { Pagination } from '@/features/search/pagination';
import { SearchForm, type Choice, type Option } from '@/features/search/search-form';
import { data } from '@/lib/database';
import { CATEGORY_LABELS, LEVEL_LABELS, MODE_LABELS, formatCount, plural } from '@/lib/format';

const WITHIN_LABELS: Record<number, string> = {
  1: 'Last day',
  3: 'Last 3 days',
  7: 'Last week',
  30: 'Last month',
};

const labelled = <T extends string | number>(values: readonly T[], labels: Record<T, string>): Option[] =>
  values.map((value) => ({ value: String(value), label: labels[value] }));

function choicesFor(filters: JobFilters): Choice[] {
  return [
    {
      name: PARAMS.category,
      placeholder: 'Any field',
      value: filters.category ?? '',
      options: labelled(CATEGORIES, CATEGORY_LABELS),
    },
    {
      name: PARAMS.level,
      placeholder: 'Any experience',
      value: filters.level ?? '',
      options: labelled(LEVELS, LEVEL_LABELS),
    },
    {
      name: PARAMS.workMode,
      placeholder: 'Office or remote',
      value: filters.workMode ?? '',
      options: labelled(WORK_MODES, MODE_LABELS),
    },
    {
      name: PARAMS.postedWithinDays,
      placeholder: 'Any time',
      value: filters.postedWithinDays ? String(filters.postedWithinDays) : '',
      options: labelled(WITHIN_DAYS, WITHIN_LABELS),
    },
  ];
}

/** Places with jobs under the current filters. The chosen one stays, even at zero. */
function placeChoice(filters: JobFilters): Choice {
  const places = data().search.countByMarket(filters);
  if (filters.market && !places.some(({ market }) => market === filters.market)) {
    places.push({ market: filters.market, jobs: 0 });
  }
  return {
    name: PARAMS.market,
    placeholder: 'Anywhere in India',
    value: filters.market ?? '',
    options: places.map(({ market, jobs }) => ({
      value: market,
      label: `${marketName(market)} (${formatCount(jobs)})`,
    })),
  };
}

export async function generateMetadata({ searchParams }: PageProps<'/'>): Promise<Metadata> {
  const { filters, page } = parseSearch(await searchParams);
  if (!isFiltered(filters)) return { alternates: { canonical: '/' } };
  const { total } = data().search.search(filters, { number: 1, size: 1 });
  return {
    title: describeSearch(filters, total),
    // Search engines should index the jobs, and not every combination of filters.
    robots: { index: false, follow: page === 1 },
  };
}

export default async function HomePage({ searchParams }: PageProps<'/'>) {
  const now = new Date();
  const { filters, page } = parseSearch(await searchParams);
  const { search, directory } = data();
  const { jobs, total } = search.search(filters, { number: page, size: PAGE_SIZE }, now);
  // An old link to page 12 of a list that has shrunk since.
  if (jobs.length === 0 && total > 0) redirect(searchHref(filters));
  const filtered = isFiltered(filters);
  const stats = directory.stats(now);

  return (
    <>
      <WindowLight now={now} faint={filtered} />
      {filtered ? (
        <h1 className="mt-8 mb-7 text-3xl leading-tight font-[560] tracking-[-0.02em] sm:text-4xl">
          {describeSearch(filters, total)}
        </h1>
      ) : (
        <div className="mt-16 mb-10 sm:mt-22">
          <h1 className="text-[clamp(2.7rem,8.4vw,4.6rem)] leading-[0.98] font-[560] tracking-[-0.035em]">
            India’s openings,
            <br />
            in one window.
          </h1>
          <p className="mt-6 max-w-lg text-[1.13rem] leading-relaxed text-soft">
            {stats.openJobs > 0 &&
              `${formatCount(stats.openJobs)} jobs from ${plural(stats.companies, 'employer')}, `}
            {stats.openJobs > 0 ? 'in India' : 'Jobs in India'} or remote and open to India. No account, and
            every link goes to the source.
          </p>
        </div>
      )}

      <SearchForm query={filters.query ?? ''} place={placeChoice(filters)} choices={choicesFor(filters)}>
        {filtered && (
          <Link href="/" scroll={false} className="px-3 py-1.5 text-soft transition-colors hover:text-ink">
            Clear
          </Link>
        )}
      </SearchForm>

      <div className="mt-14">
        {jobs.length > 0 ? (
          <>
            {/* Lists in date order have a heading for each day instead. */}
            {filters.query && <h2 className="sr-only">Results</h2>}
            <JobList jobs={jobs} now={now} byDay={!filters.query} />
            <Pagination page={page} total={total} hrefFor={(number) => searchHref(filters, number)} />
          </>
        ) : (
          <EmptyResults hasJobs={stats.openJobs > 0} />
        )}
      </div>
      <Elsewhere filters={filters} />
    </>
  );
}

function EmptyResults({ hasJobs }: { hasJobs: boolean }) {
  return (
    <div className="border-t border-line py-16">
      <p className="text-xl font-[560]">{hasJobs ? 'Nothing matches all of that.' : 'No jobs here yet.'}</p>
      <p className="mt-2 max-w-md text-soft">
        {hasJobs ? (
          'Try fewer filters or a broader word. New jobs arrive every day.'
        ) : (
          <>
            Fill the database with <code className="text-ink">npm run ingest</code>, then reload this page.
          </>
        )}
      </p>
    </div>
  );
}
