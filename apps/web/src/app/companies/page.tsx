import type { CompanySummary } from '@khidki/db';
import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { PageIntro } from '@/components/page-intro';
import { data } from '@/lib/database';
import { formatCount, plural } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Companies',
  description: 'Every employer with an open job on Khidki, from A to Z.',
  alternates: { canonical: '/companies' },
};

// The list changes with every read of the feeds, not with every deployment.
export const dynamic = 'force-dynamic';

/** The letter a name is filed under. Digits and symbols share one group. */
function initial(name: string): string {
  const letter =
    name
      .normalize('NFKD')
      .replace(/[^\p{L}\p{N}]/gu, '')[0]
      ?.toUpperCase() ?? '#';
  return /[A-Z]/.test(letter) ? letter : '#';
}

export default function CompaniesPage() {
  const companies = data().directory.companies();
  const groups = [...Map.groupBy(companies, ({ name }) => initial(name))].sort(([a], [b]) =>
    a.localeCompare(b),
  );
  return (
    <>
      <PageIntro title="Companies">
        <p>{plural(companies.length, 'employer')} with a job open now. The number is how many.</p>
      </PageIntro>
      <nav aria-label="Letters" className="-mx-2 mb-12 flex flex-wrap text-soft">
        {groups.map(([letter]) => (
          <a
            key={letter}
            href={`#${letterId(letter)}`}
            className="min-w-7 py-1 text-center transition-colors hover:text-ink"
          >
            {letter}
          </a>
        ))}
      </nav>
      <div className="space-y-12">
        {groups.map(([letter, listed]) => (
          <LetterGroup key={letter} letter={letter} companies={listed} />
        ))}
      </div>
    </>
  );
}

const letterId = (letter: string) => (letter === '#' ? 'letter-other' : `letter-${letter}`);

function LetterGroup({ letter, companies }: { letter: string; companies: CompanySummary[] }) {
  return (
    <section
      id={letterId(letter)}
      aria-label={letter}
      className="grid scroll-mt-6 gap-x-8 gap-y-4 border-t border-line pt-5 sm:grid-cols-[3rem_1fr]"
    >
      <h2 className="text-xl leading-tight text-faint">{letter}</h2>
      <ul className="gap-x-8 sm:columns-2 lg:columns-3">
        {companies.map(({ name, slug, openJobs }) => (
          <li key={slug} className="break-inside-avoid pb-2">
            <Link
              href={`/companies/${slug}` as Route}
              // Over a thousand links are on this page. Fetching them all ahead would help nobody.
              prefetch={false}
              className="underline decoration-transparent underline-offset-4 transition-colors hover:decoration-faint"
            >
              {name}
            </Link>
            <span className="ml-2 text-[0.88rem] text-faint tabular-nums">{formatCount(openJobs)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
