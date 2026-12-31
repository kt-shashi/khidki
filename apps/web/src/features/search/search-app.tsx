import type { Role } from '@khidki/core/browser';
import type { JobIndex, JobPage } from '@khidki/search';
import { useCallback, useEffect, useMemo, useState } from 'preact/hooks';
import { Pagination } from '@/components/pagination';
import { JobList, JobListByDay } from '@/features/jobs/job-list';
import { to } from '@/lib/links';
import { choicesFor, placeChoice } from './choices';
import { describeSearch } from './describe';
import { Elsewhere } from './elsewhere';
import { PAGE_SIZE, isFiltered, parseSearch, searchPath, type SearchState } from '@khidki/search';
import { loadIndex } from './load-index';
import { RememberSearch } from './remember-search';
import { SearchForm } from './search-form';

const NO_COUNTS: ReadonlyMap<Role, number> = new Map();

type Loaded = JobIndex | 'loading' | 'failed';

/** What was asked, and when. */
interface Visit {
  address: string;
  now: Date;
  typing?: boolean;
}

/** The search in the address bar, so that it can be shared, bookmarked and walked back through. */
function useAddress() {
  // Unknown while the page is built, and until the browser has looked.
  const [visit, setVisit] = useState<Visit | null>(null);
  const read = () => {
    setVisit({ address: location.search, now: new Date() });
  };
  useEffect(() => {
    read();
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, []);
  const go = useCallback(
    (path: `/search/${string}`, typing = false) => {
      const url = to(path);
      if (url !== location.pathname + location.search) {
        if (typing && visit?.typing) history.replaceState(null, '', url);
        else history.pushState(null, '', url);
      }
      setVisit({ address: location.search, now: new Date(), typing });
    },
    [visit],
  );
  return { visit, go };
}

function useJobIndex() {
  const [index, setIndex] = useState<Loaded>('loading');
  const load = () => {
    setIndex('loading');
    loadIndex().then(setIndex, () => setIndex('failed'));
  };
  useEffect(load, []);
  return { index, retry: load };
}

/** One page of results. A page past the end of a list that has shrunk becomes the last one. */
function searchWith(index: JobIndex, { filters, page }: SearchState, now: Date) {
  const read = (number: number): JobPage => index.search(filters, { number, size: PAGE_SIZE }, now);
  const asked = read(page);
  const pages = Math.max(1, Math.ceil(asked.total / PAGE_SIZE));
  const shown = Math.min(page, pages);
  return { ...(shown === page ? asked : read(shown)), page: shown, pages };
}

/** The search page. It lives in the browser, because the site has no server to ask. */
export function SearchApp() {
  const { visit, go } = useAddress();
  const { index, retry } = useJobIndex();
  const state = useMemo(() => {
    const parsed = parseSearch(new URLSearchParams(visit?.address));
    if (parsed.filters.query) parsed.filters.partial = true;
    return parsed;
  }, [visit]);
  const { filters } = state;

  const found = useMemo(() => {
    if (!visit || typeof index === 'string') return null;
    return {
      ...searchWith(index, state, visit.now),
      places: index.countByMarket(filters, visit.now),
      roles: index.countByRole(filters, visit.now),
      unverified: index.countUnverified(filters, visit.now),
      now: visit.now,
    };
  }, [visit, index, state, filters]);
  const title = describeSearch(filters, found?.counted ?? null, found?.total);

  useEffect(() => {
    if (visit) document.title = `${title} · Khidki`;
  }, [visit, title]);

  const search = useCallback(
    (params: URLSearchParams, typing = false) => {
      go(searchPath(parseSearch(params).filters), typing);
    },
    [go],
  );

  const turnTo = (page: number) => {
    go(searchPath(filters, page));
    window.scrollTo(0, 0);
  };

  return (
    <>
      <div role="status" class="mt-8 mb-7">
        <h1 class="text-3xl leading-tight font-[560] tracking-[-0.02em] sm:text-4xl">{title}</h1>
      </div>

      <SearchForm
        query={filters.query ?? ''}
        place={placeChoice(filters.market, found?.places ?? [])}
        choices={choicesFor(filters)}
        roles={filters.roles}
        without={filters.without}
        roleCounts={found?.roles ?? NO_COUNTS}
        unverified={{ on: filters.unverified ?? false, count: found?.unverified ?? 0 }}
        onSearch={search}
      >
        {isFiltered(filters) && (
          <button
            type="button"
            onClick={() => go('/search/')}
            class="px-3 py-1.5 text-soft transition-colors hover:text-ink"
          >
            Clear
          </button>
        )}
        {isFiltered(filters) && (
          <RememberSearch path={searchPath(filters)} label={describeSearch(filters, null)} />
        )}
      </SearchForm>

      <div class="mt-14" aria-busy={index === 'loading'}>
        {index === 'failed' && <Failed onRetry={retry} />}
        {index !== 'failed' && !found && <Waiting />}
        {found?.total === 0 && <Nothing />}
        {found && found.total > 0 && (
          <>
            {/* Lists in date order have a heading for each day instead. */}
            {filters.query ? (
              <>
                <h2 class="sr-only">Results</h2>
                <JobList jobs={found.jobs} now={found.now} />
              </>
            ) : (
              <JobListByDay jobs={found.jobs} now={found.now} />
            )}
            <Pagination
              page={found.page}
              pages={found.pages}
              addressOf={(page) => to(searchPath(filters, page))}
              onTurn={turnTo}
            />
          </>
        )}
      </div>
      <Elsewhere filters={filters} />
    </>
  );
}

function Waiting() {
  return (
    <ul class="jobs" aria-hidden="true">
      {Array.from({ length: 8 }, (_, row) => (
        <li key={row} class="job job-waiting" />
      ))}
    </ul>
  );
}

function Nothing() {
  return (
    <div class="border-t border-line py-16">
      <p class="text-xl font-[560]">Nothing matches all of that.</p>
      <p class="mt-2 max-w-md text-soft">Try fewer filters or a broader word. New jobs arrive every day.</p>
    </div>
  );
}

function Failed({ onRetry }: { onRetry: () => void }) {
  return (
    <div class="border-t border-line py-16">
      <p class="text-xl font-[560]">The window is stuck.</p>
      <p class="mt-2 max-w-md text-soft">
        The list of jobs did not load. Your connection may have dropped.{' '}
        <button type="button" onClick={onRetry} class="text-ink underline decoration-1 underline-offset-4">
          Try again
        </button>{' '}
        or{' '}
        <a href={to('/companies/')} class="text-ink underline decoration-1 underline-offset-4">
          browse by company
        </a>
        .
      </p>
    </div>
  );
}
