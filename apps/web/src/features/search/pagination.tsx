import type { Route } from 'next';
import Link from 'next/link';
import { formatCount } from '@/lib/format';
import { PAGE_SIZE } from './filters';

const BUTTON = 'border-line bg-field hover:border-faint rounded-full border px-5 py-2 transition-colors';

interface PaginationProps {
  page: number;
  total: number;
  hrefFor: (page: number) => string;
}

export function Pagination({ page, total, hrefFor }: PaginationProps) {
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-8 flex items-center justify-between text-[0.94rem] text-soft">
      <span className="tabular-nums">
        Page {formatCount(page)} of {formatCount(pages)}
      </span>
      <span className="flex gap-2">
        {page > 1 && (
          <Link href={hrefFor(page - 1) as Route} rel="prev" className={BUTTON}>
            Previous
          </Link>
        )}
        {page < pages && (
          <Link href={hrefFor(page + 1) as Route} rel="next" className={`${BUTTON} text-ink`}>
            Next
          </Link>
        )}
      </span>
    </nav>
  );
}
