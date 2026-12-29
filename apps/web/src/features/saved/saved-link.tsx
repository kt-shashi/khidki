'use client';

import Link from 'next/link';
import { useSaved } from './use-saved';

export function SavedLink({ className }: { className?: string }) {
  const { jobs } = useSaved();
  return (
    <Link href={'/saved'} className={className}>
      Saved
      {jobs.length > 0 && <span className="ml-1.5 text-ink tabular-nums">{jobs.length}</span>}
    </Link>
  );
}
