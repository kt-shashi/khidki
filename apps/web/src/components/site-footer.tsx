import type { Route } from 'next';
import Link from 'next/link';
import { site } from '@/lib/site';

const LINKS: { href: Route; label: string }[] = [
  { href: '/about', label: 'About' },
  { href: '/sources', label: 'Sources' },
  { href: '/removal', label: 'Remove a listing' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
];

export function SiteFooter() {
  return (
    <footer className="mx-auto mt-28 w-full max-w-5xl border-line px-5 pb-12 text-[0.94rem] text-soft sm:px-6">
      <div className="flex flex-col gap-10 border-t border-line pt-8 sm:flex-row sm:justify-between">
        <div className="max-w-md">
          <p
            lang="hi"
            className="[font-family:var(--font-wordmark)] text-2xl leading-none font-medium text-ink"
          >
            खिड़की
          </p>
          <p className="mt-4">
            An open-source window onto work in India. Not connected with the employers listed. No genuine
            employer asks you to pay for a job.
          </p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 content-start gap-x-10 gap-y-2.5 sm:grid-cols-1">
          {LINKS.map(({ href, label }) => (
            <Link key={href} href={href} className="w-fit transition-colors hover:text-ink">
              {label}
            </Link>
          ))}
          {site.repository && (
            <a href={site.repository} className="w-fit transition-colors hover:text-ink">
              Source code
            </a>
          )}
        </nav>
      </div>
    </footer>
  );
}
