import { SOURCES } from '@khidki/core';
import type { Metadata } from 'next';
import { PageIntro, Prose } from '@/components/page-intro';
import { data } from '@/lib/database';
import { formatAgo, plural } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Sources',
  description: 'Every place Khidki reads jobs from, and what each publisher says about reuse.',
  alternates: { canonical: '/sources' },
};

export const dynamic = 'force-dynamic';

export default function SourcesPage() {
  const now = new Date();
  const stats = new Map(
    data()
      .directory.sources()
      .map((entry) => [entry.source, entry]),
  );
  return (
    <>
      <PageIntro title="Sources">
        <p>
          Khidki reads only places that make their jobs public for this. Each entry quotes the publisher on
          reuse, word for word.
        </p>
      </PageIntro>

      <ul className="max-w-3xl border-b border-line">
        {SOURCES.map((source) => {
          const entry = stats.get(source.id);
          return (
            <li key={source.id} className="border-t border-line py-7">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h2 className="text-xl font-[560]">
                  <a
                    href={source.homepage}
                    className="underline decoration-transparent underline-offset-4 transition-colors hover:decoration-faint"
                  >
                    {source.name}
                  </a>
                </h2>
                <p className="text-[0.94rem] text-faint">
                  {entry ? plural(entry.openJobs, 'job') : 'Not read yet'}
                  {entry && source.kind === 'employer' && ` from ${plural(entry.boards, 'employer page')}`}
                  {entry?.lastSuccessAt && `, read ${formatAgo(entry.lastSuccessAt, now)}`}
                </p>
              </div>
              <blockquote cite={source.permission.url} className="mt-3 max-w-2xl leading-relaxed">
                “{source.permission.words}”
              </blockquote>
              <p className="mt-2 text-[0.94rem] text-soft">
                <a href={source.permission.url} className="underline decoration-1 underline-offset-4">
                  Read there
                </a>{' '}
                on {formatDate(source.permission.checked)}. {source.practice}
              </p>
            </li>
          );
        })}
      </ul>

      <Prose>
        <h2>Rules for reading</h2>
        <ul>
          <li>Follow each site’s robots.txt, and stop when a site refuses.</li>
          <li>Never sign in, solve a CAPTCHA or work around a block.</li>
          <li>Read slowly, and ask only for what has changed.</li>
          <li>Keep a short extract. The full text stays with the employer.</li>
          <li>Drop any line that holds a phone number or an email address.</li>
        </ul>

        <h2>Thanks</h2>
        <p>
          Many employer pages were found through two open directories, both under{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>: the{' '}
          <a href="https://github.com/storesignalhq/ats-job-boards">StoreSignal ATS job boards directory</a>,
          and the{' '}
          <a href="https://datahub.io/lastroundai-hiring-data/lastroundai-hiring-data/ats-directory">
            LastRound AI company directory
          </a>
          , a companion to its{' '}
          <a href="https://datahub.io/lastroundai-hiring-data/lastroundai-hiring-data/pay-transparency">
            pay transparency study
          </a>
          . Khidki kept the employers with jobs for India. The typeface is{' '}
          <a href="https://github.com/EkType/Anek">Anek</a>, by Ek Type in Mumbai.
        </p>
      </Prose>
    </>
  );
}

const longDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'long', timeZone: 'UTC' });
const formatDate = (day: string) => longDate.format(new Date(`${day}T00:00:00Z`));
