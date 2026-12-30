/** Jobs on one page of an employer's list. */
export const JOBS_PER_PAGE = 50;

/** Split a long list into pages. */
export function paginate<T>(items: readonly T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, page) =>
    items.slice(page * size, (page + 1) * size),
  );
}
