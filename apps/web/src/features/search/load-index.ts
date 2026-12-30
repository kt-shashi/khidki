import { JobIndex, unpackJobs, type SearchFile } from '@khidki/search';
import { to } from '@/lib/links';

/** Every job's facts, about 400 KB compressed. Fetched by the first page that needs it. */
export const SEARCH_INDEX = '/search-index.json';

let loading: Promise<JobIndex> | undefined;

/** The jobs, ready to search. Several callers share one download, and a failed one can be tried again. */
export function loadIndex(): Promise<JobIndex> {
  loading ??= download().catch((error: unknown) => {
    loading = undefined;
    throw error;
  });
  return loading;
}

async function download(): Promise<JobIndex> {
  const response = await fetch(to(SEARCH_INDEX));
  if (!response.ok) throw new Error(`The search file could not be read: HTTP ${response.status}`);
  return new JobIndex(unpackJobs((await response.json()) as SearchFile));
}
