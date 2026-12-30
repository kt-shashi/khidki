import { formatCount } from '@/lib/format';

const BUTTON = 'rounded-full border border-line bg-field px-5 py-2 transition-colors hover:border-faint';

interface PaginationProps {
  page: number;
  pages: number;
  addressOf: (page: number) => string;
  /** Turns the page on the spot. Without it, the links open other pages. */
  onTurn?: (page: number) => void;
}

export function Pagination({ page, pages, addressOf, onTurn }: PaginationProps) {
  if (pages <= 1) return null;
  const link = (target: number, rel: 'prev' | 'next', label: string, extra = '') => (
    <a
      href={addressOf(target)}
      rel={rel}
      class={BUTTON + extra}
      onClick={
        onTurn &&
        ((event: MouseEvent) => {
          // A new tab or window is the visitor's choice, and the address works there too.
          if (event.metaKey || event.ctrlKey || event.shiftKey) return;
          event.preventDefault();
          onTurn(target);
        })
      }
    >
      {label}
    </a>
  );
  return (
    <nav aria-label="Pages" class="mt-8 flex items-center justify-between text-[0.94rem] text-soft">
      <span class="tabular-nums">
        Page {formatCount(page)} of {formatCount(pages)}
      </span>
      <span class="flex gap-2">
        {page > 1 && link(page - 1, 'prev', 'Previous')}
        {page < pages && link(page + 1, 'next', 'Next', ' text-ink')}
      </span>
    </nav>
  );
}
