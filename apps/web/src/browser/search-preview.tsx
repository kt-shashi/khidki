import { render } from 'preact';
import { PAGE_SIZE, searchPath, type JobFilters, type JobIndex } from '@khidki/search';
import { Pagination } from '@/components/pagination';
import { JobList } from '@/features/jobs/job-list';
import { describeSearch } from '@/features/search/describe';
import { to } from '@/lib/links';

export function renderPreview(container: HTMLElement, index: JobIndex, filters: JobFilters) {
  const now = new Date();
  const found = index.search({ ...filters, partial: true }, { number: 1, size: PAGE_SIZE }, now);
  render(
    <>
      <h2 aria-live="polite" class="pb-3 text-[0.94rem] text-faint">
        {found.total
          ? describeSearch(filters, found.counted, found.total)
          : 'No matches. Try a broader word.'}
      </h2>
      {found.total > 0 && <JobList jobs={found.jobs} now={now} />}
      <Pagination
        page={1}
        pages={Math.ceil(found.total / PAGE_SIZE)}
        addressOf={(page) => to(searchPath(filters, page))}
      />
    </>,
    container,
  );
}
